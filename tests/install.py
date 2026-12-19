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
        wait(b"0.4 Alpha | Live console", 450)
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
    with guest(tmp, False) as (send, wait, keys, qmp):
        wait(b"login:", 300)
        send(b"tester\n")
        wait(b"Password:", 20)
        send(password.encode() + b"\n")
        wait(b"tester@myasec", 30)
        time.sleep(6)
        capture(qmp, "sddm")
        keys(*password, "ret")
        send(b"test -d /sys/firmware/efi && test $(findmnt -no FSTYPE /) = btrfs && ! id live && ! getent group live && ! test -e /usr/local/lib/myasec/launch && printf 'A03:%s\\n' disk\n")
        wait(b"A03:disk", 20)
        # Match the expanded prompt, never the command echoed by the terminal.
        send(b"sudo -k; sudo -p 'Admin %u: ' -v && test $(sudo -n id -u) = 0 && echo A03:$(id -un):sudo\n")
        wait(b"Admin tester: ", 90)
        send(password.encode() + b"\n")
        wait(b"A03:tester:sudo", 90)
        send(b"until busctl --user status org.kde.plasmashell >/dev/null 2>&1; do sleep 2; done; printf 'A03:%s\\n' plasma\n")
        wait(b"A03:plasma", 120)
        time.sleep(6)
        capture(qmp, "installed")
        send(b"test -r /usr/share/applications/myasec-tour.desktop && test -r /usr/share/myasec/tour/Main.qml && python /usr/share/myasec/toolbox/verify.py && grep -q '^Server' /etc/pacman.d/mirrorlist && printf 'A03:%s\\n' tools || printf 'TOOL_%s\\n' ERROR\n")
        wait(b"A03:tools", 180)
        send(b"sudo -n systemctl poweroff\n")
    (out / "installation.txt").write_text("A03 passed: offline Calamares, UEFI disk-only boot, Btrfs, no live user, sudo, Plasma, offline tools and configured package mirror.\n")
