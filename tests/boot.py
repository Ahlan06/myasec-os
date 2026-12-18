"""Boot twice offline, exercise the Wayland session and capture the display."""
import base64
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
iso = out / "myasec-os-0.3-alpha-x86_64.iso"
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
export QT_QPA_PLATFORM=wayland
dolphin "$HOME" &
konsole --separate -e bash -c 'echo "Myasec OS 0.3 Alpha"; touch "$XDG_RUNTIME_DIR/konsole-ready"; exec bash' &
for i in {1..60}; do
  if test -e "$XDG_RUNTIME_DIR/konsole-ready" && busctl --user list | grep -q '^org.kde.dolphin' && busctl --user status org.kde.plasmashell >/dev/null && busctl --user status org.kde.KWin >/dev/null; then
    printf 'A02:%s\n' desktop-ready
    break
  fi
  sleep 2
done
"""


def capture(path, attempt):
    with socket.socket(socket.AF_UNIX) as sock:
        sock.settimeout(15)
        sock.connect(path)
        target = (out / f"desktop-{attempt}.ppm").resolve()
        with sock.makefile("rb") as stream:
            if "QMP" not in json.loads(stream.readline()):
                raise RuntimeError("Missing QMP greeting")
            for command in [{"execute": "qmp_capabilities"},
                            {"execute": "screendump", "arguments": {"filename": str(target)}}]:
                sock.sendall(json.dumps(command).encode() + b"\n")
                while True:
                    reply = json.loads(stream.readline())
                    if "error" in reply:
                        raise RuntimeError(reply)
                    if "return" in reply:
                        break
        if not target.exists() or target.stat().st_size < 100000:
            raise RuntimeError("Display capture failed")


def boot(attempt):
    kvm = kvm_available()
    with tempfile.TemporaryDirectory() as tmp, (out / f"boot-{attempt}.log").open("wb") as log:
        nvram = shutil.copy(firmware / "OVMF_VARS_4M.fd", tmp)
        monitor = tmp + "/monitor"
        cmd = ["qemu-system-x86_64", "-machine", "q35", "-accel", "kvm" if kvm else "tcg",
               "-cpu", "host" if kvm else "max", "-smp", "2", "-m", "4096",
               "-nic", "none", "-display", "none", "-vga", "virtio" if attempt == 1 else "std",
               "-device", "qemu-xhci", "-device", "usb-tablet",
               "-serial", "stdio", "-qmp", f"unix:{monitor},server,nowait", "-no-reboot",
               "-drive", f"if=pflash,format=raw,readonly=on,file={firmware}/OVMF_CODE_4M.fd",
               "-drive", f"if=pflash,format=raw,file={nvram}", "-cdrom", str(iso)]
        print("Starting", cmd, flush=True)
        with subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                              stderr=subprocess.STDOUT) as vm, selectors.DefaultSelector() as sel:
            sel.register(vm.stdout, selectors.EVENT_READ)
            deadline = time.monotonic() + (330 if kvm else 1100)
            data = b""
            sent = ready = False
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
                    if not sent and b"0.3 Alpha | Live console" in data:
                        time.sleep(2)
                        payload = base64.b64encode(probe.encode())
                        vm.stdin.write(b"echo " + payload + b" | base64 -d | bash\n")
                        vm.stdin.flush()
                        sent = True
                    if not ready and b"A02:desktop-ready" in data:
                        time.sleep(6)
                        capture(monitor, attempt)
                        vm.stdin.write(b"systemctl poweroff || busctl --user call org.kde.Shutdown /Shutdown org.kde.Shutdown logoutAndShutdown\n")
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
