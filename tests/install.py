"""A03. Operate the real wizard, then boot only the disposable disk."""
from contextlib import contextmanager
import json
from pathlib import Path
import secrets
import shutil
import socket
import subprocess
import tempfile
import time

from boot import capture, firmware, iso, kvm_available, out


@contextmanager
def guest(tmp, installing):
    kvm = kvm_available()
    stage = "install" if installing else "installed"
    serial = str(tmp / "serial")
    monitor = str(tmp / "qmp")
    nvram = shutil.copy(firmware / "OVMF_VARS_4M.fd", tmp / stage)
    cmd = ["qemu-system-x86_64", "-machine", "q35", "-accel", "kvm" if kvm else "tcg",
           "-cpu", "host" if kvm else "max", "-smp", "2", "-m", "4096", "-nic", "none",
           "-display", "none", "-vga", "virtio", "-no-reboot",
           "-serial", f"unix:{serial},server=on,wait=on",
           "-qmp", f"unix:{monitor},server=on,wait=off",
           "-drive", f"if=pflash,format=raw,readonly=on,file={firmware}/OVMF_CODE_4M.fd",
           "-drive", f"if=pflash,format=raw,file={nvram}",
           "-drive", f"if=virtio,format=raw,file={tmp}/disk"]
    if installing:
        cmd += ["-cdrom", str(iso), "-boot", "order=d"]
    print(f"Starting {stage}: ISO={installing}, KVM={kvm}", flush=True)
    with subprocess.Popen(cmd) as vm, socket.socket(socket.AF_UNIX) as tty:
        try:
            for _ in range(100):
                if vm.poll() is not None:
                    raise RuntimeError(f"QEMU exited during {stage} startup: {vm.returncode}")
                if Path(serial).exists():
                    break
                time.sleep(.1)
            tty.connect(serial)
            tty.settimeout(1)
            def wait(marker, timeout):
                end = time.monotonic() + timeout
                data = b""
                while time.monotonic() < end:
                    try:
                        chunk = tty.recv(65536)
                    except socket.timeout:
                        continue
                    if not chunk:
                        break
                    data += chunk
                    if b"TOOL_ERROR" in data:
                        raise RuntimeError("Installed offline diagnostics failed: " + data[-1800:].decode(errors="replace").replace(password, "[redacted]"))
                    if b"Failed at line " in data:
                        print(data[-5000:].decode(errors="replace").replace(password, "[redacted]") if installing else "Installed session: serial output withheld")
                        raise RuntimeError("Deployment failed")
                    if marker in data:
                        if marker.startswith(b"A03:"):
                            print(marker.decode(), flush=True)
                        return
                print(data[-5000:].decode(errors="replace").replace(password, "[redacted]") if installing else "Installed session: serial output withheld")
                if not installing and marker.startswith(b"A03:"):
                    # Ask only for setup diagnostics. Never print the login stream or its password.
                    tty.sendall(b"""printf 'WELCOME_%s\\n' BEGIN
test -r /etc/xdg/autostart/myasec-welcome.desktop && echo 'Autostart file present'
systemctl --user is-active xdg-desktop-autostart.target
systemctl --user list-units --all --no-pager --plain | grep -i myasec
sudo -n journalctl -b --no-pager -o cat --user-unit='app-*myasec*' | tail -30
test -f ~/.local/state/myasec/welcome.json && cat ~/.local/state/myasec/welcome.json
printf '\\nWELCOME_%s\\n' END
""")
                    report = b""
                    until = time.monotonic() + 10
                    while b"WELCOME_END" not in report and time.monotonic() < until:
                        try:
                            chunk = tty.recv(32768)
                        except socket.timeout:
                            continue
                        if not chunk:
                            break
                        report += chunk
                    if b"WELCOME_BEGIN" in report:
                        print(report.split(b"WELCOME_BEGIN", 1)[1][-3500:].decode(errors="replace").replace(password, "[redacted]"))
                raise TimeoutError(marker)
            def keys(*seq):
                with socket.socket(socket.AF_UNIX) as q:
                    q.connect(monitor)
                    q.settimeout(10)
                    with q.makefile("rb") as f:
                        json.loads(f.readline())
                        for key in (None, *seq):
                            msg = {"execute": "qmp_capabilities"} if not key else {
                                "execute": "human-monitor-command",
                                "arguments": {"command-line": "sendkey " + key + " 40"}}
                            q.sendall(json.dumps(msg).encode() + b"\n")
                            response = json.loads(f.readline())
                            while "event" in response:
                                response = json.loads(f.readline())
                            if "error" in response or response["return"] not in ("", {}):
                                raise RuntimeError(response)
                            time.sleep(.13)
            yield tty.sendall, wait, keys, monitor
            # Keep draining the serial socket while the kernel writes shutdown logs.
            deadline = time.monotonic() + 100
            tail = b""
            while vm.poll() is None and time.monotonic() < deadline:
                try:
                    block = tty.recv(65536)
                    if not block:
                        break
                    tail = (tail + block)[-1800:]
                except socket.timeout:
                    pass
            if vm.poll() is None and time.monotonic() >= deadline:
                print(tail.decode(errors="replace").replace(password, "[redacted]") if installing else "Installed session did not shut down")
            if vm.wait(timeout=10) != 0:
                raise RuntimeError("VM shutdown failed")
        except Exception:
            if vm.poll() is None and Path(monitor).exists():
                capture(monitor, stage + "-failure")
            raise
        finally:
            if vm.poll() is None:
                vm.kill()
                vm.wait()
            for sock in (serial, monitor):
                Path(sock).unlink(missing_ok=True)


with tempfile.TemporaryDirectory() as name:
    tmp = Path(name)
    with (tmp / "disk").open("xb") as disk:
        disk.truncate(40 * 1024**3)
    password = secrets.token_hex(10)
    with guest(tmp, True) as (send, wait, keys, qmp):
        wait(b"0.5 Alpha | Live console", 450)
        send(b"until busctl --user status org.kde.plasmashell >/dev/null 2>&1; do sleep 2; done; printf 'GUI:%s\\n' ready\n")
        wait(b"GUI:ready", 300)
        time.sleep(6)
        send(b"systemd-run --user --unit=myasec-install /usr/bin/sudo -n /usr/bin/bash /usr/local/lib/myasec/launch\n")
        send(b"for i in {1..100}; do if test -f /var/log/myasec-install.log; then sleep 3; cat /var/log/myasec-install.log; tail /var/log/myasec-launch.log; printf 'A03:%s\\n' started; break; fi; sleep 1; done\n")
        wait(b"A03:started", 110)
        time.sleep(5)
        capture(qmp, "target")
        keys("left", "ret")
        time.sleep(10)
        capture(qmp, "welcome")
        keys("alt-n")
        time.sleep(2)
        keys(*"tester", "tab", "ctrl-a", *"tester", "tab", "ctrl-a", *"myasec",
             "tab", *password, "tab", *password)
        time.sleep(2)
        capture(qmp, "account")
        keys("alt-n")
        time.sleep(2)
        capture(qmp, "summary")
        keys("alt-i")
        time.sleep(2)
        keys("alt-i")
        time.sleep(10)
        capture(qmp, "progress")
        send(b"tail -n 20 /var/log/myasec-launch.log; tail -n 15 /var/log/myasec-install.log; test -b /dev/vda2 && printf 'A03:%s\\n' partitioned\n")
        wait(b"A03:partitioned", 18)
        send(b"for i in {1..250}; do grep -q '^Installation complete' /var/log/myasec-install.log && { printf 'A03:%s\\n' copied; break; }; sleep 2; done; tail -n 20 /var/log/myasec-install.log\n")
        wait(b"A03:copied", 520)
        time.sleep(10)
        capture(qmp, "finished")
        # Calamares has Restart now selected. -no-reboot stops QEMU on reset.
        keys("alt-d")
        # Fall back to the desktop power action if logout was inhibited.
        time.sleep(6)
        try:
            send(b"systemctl --no-ask-password poweroff || busctl --user call org.kde.Shutdown /Shutdown org.kde.Shutdown logoutAndShutdown\n")
        except BrokenPipeError:
            pass
    # Three genuine logins. First interrupt Welcome, then finish it, then check persistence.
    for visit in range(3):
        with guest(tmp, False) as (send, wait, keys, qmp):
            wait(b"login:", 300)
            send(b"tester\n")
            wait(b"Password:", 20)
            send(password.encode() + b"\n")
            wait(b"tester@myasec", 30)
            time.sleep(7)
            if visit == 0:
                capture(qmp, "sddm")
            keys(*password, "ret")
            send(b"test -d /sys/firmware/efi && test $(findmnt -no FSTYPE /) = btrfs && ! id live && ! getent group live && ! test -e /usr/local/lib/myasec/launch && printf 'A03:%s\\n' disk\n")
            wait(b"A03:disk", 20)
            send(b"sudo -k; sudo -p 'Admin %u: ' -v && test $(sudo -n id -u) = 0 && echo A03:$(id -un):sudo\n")
            wait(b"Admin tester: ", 90)
            send(password.encode() + b"\n")
            wait(b"A03:tester:sudo", 90)
            send(b"until busctl --user status org.kde.plasmashell >/dev/null 2>&1; do sleep 2; done; printf 'A03:%s\\n' plasma\n")
            wait(b"A03:plasma", 120)
            send(b"state=$HOME/.local/state/myasec/welcome.json; running() { pgrep -u \"$UID\" -f '/usr/share/myasec/welcome/[m]ain.py --autostart' >/dev/null; }\n")

            def verify(condition, marker, seconds=25):
                # The matched marker never occurs in the command echoed on the serial console.
                command = ("for i in {1.." + str(seconds) + "}; do if " + condition
                           + "; then printf 'A03:%s\\n' " + marker + "; break; fi; sleep 1; done\n")
                send(command.encode())
                wait(("A03:" + marker).encode(), seconds + 10)

            def screen(name, *sequence):
                keys(*sequence)
                time.sleep(1.7)
                capture(qmp, "setup-" + name)

            if visit < 2:
                verify("running && test -s \"$state\"", "started-welcome", 50)
                time.sleep(5)
            if visit == 0:
                screen("en")
                screen("fr", "2")
                screen("keyboard", "ret", "2")
                screen("network", "ret")
                screen("themes", "ret", "2")
                screen("profiles", "ret", "3", "4")
                verify("""grep -q '"page": 4' "$state" && grep -q '"french": true' "$state" && grep -q '"theme": "Azur"' "$state" && grep -Fq '["cloud", "devops"]' "$state" """, "draft")
                keys("esc")
                verify("""! running && grep -q '"status": "draft"' "$state" && ! test -e ~/.config/Myasec/Toolbox.conf""", "interrupted")
                capture(qmp, "installed")
                send(b"test -r /usr/share/applications/myasec-tour.desktop && test -r /usr/share/myasec/tour/Main.qml && python /usr/share/myasec/toolbox/verify.py && grep -q '^Server' /etc/pacman.d/mirrorlist && printf 'A03:%s\\n' tools || printf 'TOOL_%s\\n' ERROR\n")
                wait(b"A03:tools", 180)
            elif visit == 1:
                screen("resumed")
                screen("review", "ret")
                verify("""grep -q '"page": 5' "$state" && grep -q '"keyboard": "fr"' "$state" """, "resumed")
                keys("ret")
                verify("""! running && grep -q '"status": "done"' "$state" && grep -Fxq 'choices=cloud devops' ~/.config/Myasec/Toolbox.conf""", "confirmed", 100)
            else:
                time.sleep(9)
                verify("""! running && grep -q '"status": "done"' "$state" && grep -Fxq 'LayoutList=fr' ~/.config/kxkbrc && grep -Fxq 'LANG=fr_FR.UTF-8' ~/.config/plasma-localerc && grep -Fxq 'LookAndFeelPackage=org.myasec.azur.desktop' ~/.config/kdeglobals""", "preferences")
                verify(r"""tr '\0' '\n' < /proc/$(pgrep -u "$UID" -xo plasmashell)/environ | grep -Fxq 'LANG=fr_FR.UTF-8'""", "french-session")
                capture(qmp, "setup-finished")
            send(b"sudo -n systemctl poweroff\n")
    (out / "installation.txt").write_text(
        "A03 passed: offline Calamares, UEFI disk-only boots, Btrfs, no live user, sudo, Plasma, offline tools and configured package mirror.\n"
        "Welcome passed: first login, offline setup, interruption, second login resume, French, AZERTY settings, Azur and deferred Cloud + DevOps. Third login in French without Welcome.\n")
