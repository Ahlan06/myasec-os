"""A01: boot twice with fresh UEFI variables, no network and no target disk."""
import os
from pathlib import Path
import selectors
import shutil
import subprocess
import tempfile
import time

out = Path("out")
iso = out / "myasec-os-0.1-alpha-x86_64.iso"
firmware = Path("/usr/share/OVMF")


def boot(attempt):
    with tempfile.TemporaryDirectory() as tmp, (out / f"boot-{attempt}.log").open("wb") as log:
        nvram = shutil.copy(firmware / "OVMF_VARS_4M.fd", tmp)
        cmd = ["qemu-system-x86_64", "-machine", "q35,accel=tcg", "-cpu", "max",
               "-smp", "2", "-m", "4096", "-nic", "none", "-display", "none",
               "-serial", "stdio", "-monitor", "none", "-no-reboot",
               "-drive", f"if=pflash,format=raw,readonly=on,file={firmware}/OVMF_CODE_4M.fd",
               "-drive", f"if=pflash,format=raw,file={nvram}", "-cdrom", str(iso)]
        with subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                              stderr=subprocess.STDOUT) as vm, selectors.DefaultSelector() as sel:
            sel.register(vm.stdout, selectors.EVENT_READ)
            deadline = time.monotonic() + 300
            data = b""
            sent = False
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
                    if not sent and b"Temporary root session" in data:
                        time.sleep(1)
                        vm.stdin.write(b"test -d /sys/firmware/efi && printf 'A01:%s:%s:%s\\n' \"$(uname -m)\" \"$(uname -n)\" \"$(id -u)\" && poweroff\n")
                        vm.stdin.flush()
                        sent = True
                else:
                    raise TimeoutError("UEFI boot or shutdown timed out")
                if (vm.wait(timeout=10) != 0 or b"A01:x86_64:myasec-live:0" not in data
                        or b"Power down" not in data):
                    raise RuntimeError("Missing live UEFI shell proof or QEMU error")
                print(f"A01 boot {attempt} passed")
            except Exception:
                print(data[-2500:].decode(errors="replace"))
                raise
            finally:
                if vm.poll() is None:
                    vm.kill()


for index in (1, 2):
    boot(index)
