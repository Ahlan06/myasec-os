"""Boot twice offline, exercise the Wayland session and capture the display."""
import base64
import gzip
import json
import os
import getpass
from pathlib import Path
import selectors
import shutil
import socket
import subprocess
import tempfile
import time

out = Path("out")
version = (Path(__file__).resolve().parents[1] / "iso/VERSION").read_text().strip()
iso = out / f"myasec-os-{version}-alpha-x86_64.iso"
live_console = f"Myasec OS {version} Alpha | Live console".encode()
firmware = Path("/usr/share/OVMF")
def kvm_available():
    """Recheck permission for each VM. Device ACLs can change between boots."""
    device = "/dev/kvm"
    mode = os.R_OK | os.W_OK
    if (os.getenv("GITHUB_ACTIONS") == "true" and Path(device).is_char_device()
            and not os.access(device, mode)):
        subprocess.run(["sudo", "-n", "setfacl", "-m", f"u:{getpass.getuser()}:rw", device],
                       check=True)
    return os.access(device, mode)



# Run from the serial session as the same unprivileged user as Plasma.
probe = r"""
test -d /sys/firmware/efi && printf 'A01:%s:%s:%s\n' "$(uname -m)" "$(uname -n)" "$(id -u)"
export DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/1000/bus
for i in {1..90}; do
  if systemctl --user is-active --quiet plasma-plasmashell.service && busctl --user status org.kde.plasmashell >/dev/null 2>&1 && busctl --user status org.kde.KWin >/dev/null 2>&1; then break; fi
  sleep 2
done
systemctl --user --failed
systemctl --user show-environment | grep WAYLAND_DISPLAY
export WAYLAND_DISPLAY=$(systemctl --user show-environment | sed -n 's/^WAYLAND_DISPLAY=//p')
test -S "$XDG_RUNTIME_DIR/$WAYLAND_DISPLAY" || exit 1
# Bring the serial probe into the same settings context as applications opened in Plasma.
while IFS= read -r entry; do
  case "$entry" in
    XDG_CONFIG_DIRS=*|XDG_CURRENT_DESKTOP=*|KDE_FULL_SESSION=*|KDE_SESSION_VERSION=*|QT_QPA_PLATFORMTHEME=*) export "$entry";;
  esac
done < <(systemctl --user show-environment)
export QT_QPA_PLATFORM=wayland
test -r /usr/share/applications/myasec-welcome.desktop && ! test -f /etc/xdg/autostart/myasec-welcome.desktop || { echo TOOL_ERROR; exit 1; }
python /usr/share/myasec/toolbox/verify.py || { echo TOOL_ERROR; exit 1; }
printf 'TOOLS:%s\n' ready
# The sandbox stays on: Brave refuses to start when it cannot use it.
test "$(xdg-mime query default x-scheme-handler/https)" = brave-browser.desktop || { echo TOOL_ERROR; exit 1; }
timeout 90 brave-browser --headless=new --disable-gpu --user-data-dir="$(mktemp -d)" --dump-dom 'data:text/html,<title>x</title><p>page</p>' 2>/dev/null | grep -q '<p>page</p>' || { echo TOOL_ERROR; exit 1; }
printf 'BROWSER:%s\n' "$(brave-browser --version)"
if test "$CHECK_THEMES" = 1; then
  sleep 6
  test "$(plasma-apply-lookandfeel --list | grep -c '^org.myasec')" -eq 3 || { echo THEME_ERROR; exit 1; }
  grep -q '^plugin=org.myasec.pulse$' ~/.config/plasma-org.kde.plasma.desktop-appletsrc || { echo THEME_ERROR; exit 1; }
  grep -E '^plugin=org.myasec|^launchers=' ~/.config/plasma-org.kde.plasma.desktop-appletsrc
  check_gtk() {
    for version in 3.0 4.0; do
      python - "$version" "$1" <<'GTK' || return 1
import gi, sys
gi.require_version("Gtk", sys.argv[1])
from gi.repository import Gtk
name = Gtk.Settings.get_default().get_property("gtk-theme-name")
print(f"GTK {sys.argv[1]}: {name}")
assert name == sys.argv[2], (name, sys.argv[2])
GTK
    done
  }
  check_gtk MacTahoe-Dark || { echo THEME_ERROR; exit 1; }
  grep -q '^plugin=org.myasec.control$' ~/.config/plasma-org.kde.plasma.desktop-appletsrc || { echo THEME_ERROR; exit 1; }
  grep -q '^plugin=org.myasec.appname$' ~/.config/plasma-org.kde.plasma.desktop-appletsrc || { echo THEME_ERROR; exit 1; }
  grep -q '^plugin=org.kde.milou$' ~/.config/plasma-org.kde.plasma.desktop-appletsrc || { echo THEME_ERROR; exit 1; }
  ! journalctl --user -b | grep -E 'org\.myasec\.appname.*main\.qml' || { echo THEME_ERROR; exit 1; }
  for theme in Azur Aurore Eclipse; do
    python /usr/share/myasec/appearance.py --apply "$theme" || { echo THEME_ERROR; exit 1; }
    sleep 4
    active=$(kreadconfig6 --file kdeglobals --group KDE --key LookAndFeelPackage)
    qt=$(kreadconfig6 --file kdeglobals --group KDE --key widgetStyle)
    echo "Global theme: $active Qt=$qt"
    if test "$theme" = Eclipse; then
      expected=kvantum-dark
      gtk=MacTahoe-Dark
    else
      expected=kvantum
      gtk=MacTahoe-Light
    fi
    test "${qt,,}" = "$expected" && check_gtk "$gtk" || { echo THEME_ERROR; exit 1; }
    icons=$(kreadconfig6 --file kdeglobals --group Icons --key Theme)
    palette=$(kreadconfig6 --file kdeglobals --group General --key ColorScheme)
    style=$(kreadconfig6 --file plasmarc --group Theme --key name)
    deco=$(kreadconfig6 --file kwinrc --group org.kde.kdecoration2 --key theme)
    echo "Icons=$icons Colors=$palette Style=$style Decoration=$deco"
    test "$style/$deco" = "Myasec$theme/__aurorae__svg__Myasec$theme" || { echo THEME_ERROR; exit 1; }
    test "$icons/$palette" = "Myasec$theme/Myasec$theme" || { echo THEME_ERROR; exit 1; }
    test "$active" = "org.myasec.${theme,,}.desktop" || { echo THEME_ERROR; exit 1; }
    grep -E '^(MemAvailable|MemTotal)' /proc/meminfo
    if test "$theme" = Eclipse; then
      wpctl set-volume @DEFAULT_AUDIO_SINK@ 0.40
      wpctl get-volume @DEFAULT_AUDIO_SINK@
    fi
    printf 'THEME:%s\n' "$theme"
    if test "$theme" != Aurore; then
      sleep 10
      if test "$theme" = Eclipse; then
        volume=$(wpctl get-volume @DEFAULT_AUDIO_SINK@)
        focus=$(kreadconfig6 --file plasmanotifyrc --group DoNotDisturb --key Until)
        echo "Control Center after click: $volume Focus=$focus"
        test -n "$focus" && [[ "$volume" =~ ^Volume:\ 0\.[56789] ]] || { echo THEME_ERROR; exit 1; }
        sleep 6
      fi
      journalctl --user -b --no-pager -u plasma-plasmashell | grep -Ei 'myasec|GlassSlider|Commands.qml' | tail -25
      python /usr/share/myasec/appearance.py &
      picker=$!
      sleep 5
      kill -0 "$picker" || { echo THEME_ERROR; exit 1; }
      if test "$theme" = Azur; then
        printf 'THEME:%s\n' light-picker
      else
        printf 'THEME:%s\n' selector
      fi
      sleep 3
      kill "$picker"
    else
      sleep 3
    fi
  done
  test -r /usr/share/applications/myasec-tour.desktop || { echo TOOL_ERROR; exit 1; }
  python /usr/share/myasec/tour/main.py &
  tour=$!
  sleep 6
  kill -0 "$tour" || { echo TOOL_ERROR; exit 1; }
  printf 'THEME:%s\n' tour
  for i in {1..30}; do kill -0 "$tour" 2>/dev/null || break; sleep 1; done
  if kill -0 "$tour" 2>/dev/null || ! wait "$tour"; then echo TOOL_ERROR; exit 1; fi
  test "$(kreadconfig6 --file kdeglobals --group KDE --key LookAndFeelPackage)" = org.myasec.eclipse.desktop || { echo THEME_ERROR; exit 1; }
  for view in toolbox profiles wireshark; do
    case "$view" in
      toolbox) python /usr/share/myasec/toolbox/main.py & ;;
      profiles) python /usr/share/myasec/toolbox/main.py --profiles & ;;
      wireshark) wireshark -r /usr/share/myasec/toolbox/example.pcap & ;;
    esac
    tool=$!
    sleep 10
    kill -0 "$tool" || { echo TOOL_ERROR; exit 1; }
    printf 'THEME:%s\n' "$view"
    if test "$view" = toolbox; then sleep 12; else sleep 3; fi
    kill "$tool"
  done
fi
konsole --separate -e bash -c '. /etc/profile.d/myasec.sh; touch "$XDG_RUNTIME_DIR/konsole-ready"; exec bash' &
sleep 3
dolphin "$HOME" &
for i in {1..60}; do
  if test -e "$XDG_RUNTIME_DIR/konsole-ready" && busctl --user list | grep -q '^org.kde.dolphin' && busctl --user status org.kde.plasmashell >/dev/null && busctl --user status org.kde.KWin >/dev/null; then
    printf 'A02:%s\n' desktop-ready
    break
  fi
  sleep 2
done
"""


def qmp_command(path, command):
    with socket.socket(socket.AF_UNIX) as sock:
        sock.settimeout(15)
        sock.connect(path)
        with sock.makefile("rb") as stream:
            if "QMP" not in json.loads(stream.readline()):
                raise RuntimeError("Missing QMP greeting")
            for msg in ({"execute": "qmp_capabilities"}, command):
                sock.sendall(json.dumps(msg).encode() + b"\n")
                while True:
                    reply = json.loads(stream.readline())
                    if "error" in reply:
                        raise RuntimeError(reply)
                    if "return" in reply:
                        break


def capture(path, attempt):
    target = (out / f"desktop-{attempt}.ppm").resolve()
    qmp_command(path, {"execute": "screendump", "arguments": {"filename": str(target)}})
    if not target.exists() or target.stat().st_size < 100000:
        raise RuntimeError("Display capture failed")


def send_key(path, keys):
    qmp_command(path, {"execute": "send-key",
                       "arguments": {"keys": [{"type": "qcode", "data": key} for key in keys]}})


def click(path, w, h, x, y):
    move = [{"type": "abs", "data": {"axis": axis, "value": round(32767 * pixel / size)}}
            for axis, pixel, size in (("x", x, w), ("y", y, h))]
    qmp_command(path, {"execute": "input-send-event", "arguments": {"events": move}})
    time.sleep(.25)
    for down in (True, False):
        button = {"type": "btn", "data": {"button": "left", "down": down}}
        qmp_command(path, {"execute": "input-send-event", "arguments": {"events": [button]}})
        time.sleep(.15)


def exercise_controls(path):
    # Find the active volume track by its theme color, independent of panel margins.
    data = (out / "desktop-control-Eclipse.ppm").read_bytes()
    _, geometry, _, rgb = data.split(b"\n", 3)
    w, h = map(int, geometry.split())
    accent = bytes.fromhex("b29aff")
    rows = []
    for y in range(260, min(440, h)):
        line = rgb[(y*w+w-370)*3:(y*w+w)*3]
        if 62 < line.count(accent) < 140:
            rows.append((w - 370 + line.find(accent * 20)//3, y))
    if not rows:
        raise RuntimeError("Cannot locate the active volume slider")
    x, y = rows[len(rows)//2]
    click(path, w, h, x + 172, y)
    click(path, w, h, w - 105, 125)
    time.sleep(1)
    capture(path, "controls-active")


def control_center(path, theme):
    send_key(path, ["meta_l", "shift", "c"])
    time.sleep(4)
    capture(path, "control-" + theme)
    if theme == "Eclipse":
        exercise_controls(path)
    send_key(path, ["esc"])
    if theme == "Eclipse":
        time.sleep(.6)
        send_key(path, ["alt", "spc"])
        time.sleep(1.5)
        for key in "kate":
            send_key(path, [key])
            time.sleep(.2)
        time.sleep(1)
        capture(path, "search")
        send_key(path, ["esc"])
    # Compare the upper-right desktop quadrant before and after the shortcut.
    def sample(tag):
        data = (out / f"desktop-{tag}.ppm").read_bytes()
        _, geometry, _, rgb = data.split(b"\n", 3)
        w, h = map(int, geometry.split())
        return bytes(rgb[3 * (y*w+x)] for y in range(50, h*2//3, 5) for x in range(w*2//3, w, 5))
    before = sample(theme)
    after = sample("control-" + theme)
    return sum(abs(a-b) > 12 for a,b in zip(before, after)) > len(before) * .16


def exercise_tour(path):
    """Navigate the real Wayland window and preview Azur without changing the desktop."""
    def sample(tag):
        data = (out / f"desktop-{tag}.ppm").read_bytes()
        _, geometry, _, rgb = data.split(b"\n", 3)
        w, h = map(int, geometry.split())
        return bytes(rgb[3 * (y*w+x)+1] for y in range(h//3, 2*h//3, 6)
                     for x in range(w//4, 3*w//4, 6))

    previous = sample("tour")
    send_key(path, ["ctrl", "l"])
    time.sleep(.8)
    capture(path, "tour-fr")
    for tag in ("tour-themes", "tour-shortcuts", "tour-tools"):
        send_key(path, ["right"])
        time.sleep(1.3)
        if tag == "tour-themes":
            send_key(path, ["2"])
            time.sleep(1)
        capture(path, tag)
        current = sample(tag)
        if sum(abs(a-b) > 18 for a, b in zip(previous, current)) < len(current) * .10:
            raise RuntimeError(f"Tour did not change page: {tag}")
        previous = current
    send_key(path, ["esc"])


def exercise_toolbox(path):
    # The static document is already in the guest. Send real keyboard events via QMP.
    def sample(tag):
        data = (out / f"desktop-{tag}.ppm").read_bytes()
        _, geometry, _, rgb = data.split(b"\n", 3)
        w, h = map(int, geometry.split())
        return bytes(rgb[3 * (y*w+x)+1] for y in range(h//4, 3*h//4, 3)
                     for x in range(w//5, 4*w//5, 3))

    before = sample("toolbox")
    send_key(path, ["ctrl", "l"])
    time.sleep(1.3)
    capture(path, "toolbox-fr")
    send_key(path, ["ctrl", "3"])
    time.sleep(1.4)
    capture(path, "toolbox-cloud")
    send_key(path, ["ctrl", "f"])
    time.sleep(.5)
    for key in "wire":
        send_key(path, [key])
        time.sleep(.2)
    time.sleep(1.1)
    capture(path, "toolbox-search")
    after = sample("toolbox-search")
    if sum(abs(a-b) > 12 for a,b in zip(before, after)) < len(after) * .05:
        raise RuntimeError("Toolbox search did not change the displayed tool list")


def boot(attempt):
    kvm = kvm_available()
    with tempfile.TemporaryDirectory() as tmp, (out / f"boot-{attempt}.log").open("wb") as log:
        nvram = shutil.copy(firmware / "OVMF_VARS_4M.fd", tmp)
        monitor = tmp + "/monitor"
        cmd = ["qemu-system-x86_64", "-machine", "q35", "-accel", "kvm" if kvm else "tcg",
               "-cpu", "host" if kvm else "max", "-smp", "2", "-m", "4096",
               "-nic", "none", "-display", "none", "-vga", "virtio" if attempt == 1 else "std",
               "-audiodev", "none,id=audio", "-device", "ich9-intel-hda", "-device", "hda-duplex,audiodev=audio",
               "-device", "qemu-xhci", "-device", "usb-tablet",
               "-serial", "stdio", "-qmp", f"unix:{monitor},server,nowait", "-no-reboot",
               "-drive", f"if=pflash,format=raw,readonly=on,file={firmware}/OVMF_CODE_4M.fd",
               "-drive", f"if=pflash,format=raw,file={nvram}", "-cdrom", str(iso)]
        print("Starting", cmd, flush=True)
        with subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                              stderr=subprocess.STDOUT) as vm, selectors.DefaultSelector() as sel:
            sel.register(vm.stdout, selectors.EVENT_READ)
            deadline = time.monotonic() + (520 if kvm else 1500)
            data = b""
            sent = ready = False
            captured = set()
            opened = set()
            try:
                while time.monotonic() < deadline:
                    if not sel.select(1):
                        continue
                    chunk = os.read(vm.stdout.fileno(), 8192)
                    if not chunk:
                        break
                    log.write(chunk)
                    log.flush()
                    data += chunk
                    if not sent and live_console in data:
                        time.sleep(2)
                        payload = base64.b64encode(gzip.compress((f"CHECK_THEMES={int(attempt == 1)}\n" + probe).encode()))
                        if len(payload) > 4000:
                            raise ValueError("Serial probe exceeds terminal line limit")
                        vm.stdin.write(b"echo " + payload + b" | base64 -d | gzip -d | bash\n")
                        vm.stdin.flush()
                        sent = True
                    if b"TOOL_ERROR" in data:
                        capture(monitor, "error")
                        raise RuntimeError("Offline tools failed")
                    if b"THEME_ERROR" in data:
                        capture(monitor, "error")
                        raise RuntimeError("The Plasma appearance switch failed")
                    for theme in ("Azur", "Aurore", "Eclipse", "selector", "light-picker",
                                  "tour", "toolbox", "profiles", "wireshark"):
                        if theme not in captured and f"THEME:{theme}".encode() in data:
                            capture(monitor, theme)
                            captured.add(theme)
                            if theme == "toolbox":
                                exercise_toolbox(monitor)
                            if theme == "tour":
                                exercise_tour(monitor)
                            if theme in ("Azur", "Eclipse") and control_center(monitor, theme):
                                opened.add(theme)
                    if not ready and b"A02:desktop-ready" in data:
                        if b"TOOLS:ready" not in data or (attempt == 1 and len(captured) != 9):
                            raise RuntimeError("Incomplete theme evidence")
                        time.sleep(6)
                        capture(monitor, attempt)
                        if attempt == 1 and data.count(b"Myasec Toolbox ready") < 2:
                            raise RuntimeError("Toolbox web view did not initialize on both pages")
                        if attempt == 1 and len(opened) != 2:
                            raise RuntimeError("Control Center did not open on both palettes")
                        vm.stdin.write(b"systemctl --no-ask-password poweroff || busctl --user call org.kde.Shutdown /Shutdown org.kde.Shutdown logoutAndShutdown\n")
                        vm.stdin.flush()
                        ready = True
                else:
                    capture(monitor, attempt)
                    raise TimeoutError("Desktop boot or shutdown timed out")
                if (vm.wait(timeout=10) != 0 or b"A01:x86_64:myasec-live:1000" not in data
                        or not ready or b"Power down" not in data):
                    raise RuntimeError("Missing UEFI, desktop or shutdown proof")
                print(f"A01/A02 boot {attempt} passed", flush=True)
            except Exception:
                print(data[-3500:].decode(errors="replace"))
                raise
            finally:
                if vm.poll() is None:
                    vm.kill()


if __name__ == "__main__":
    for index in (1, 2):
        boot(index)
