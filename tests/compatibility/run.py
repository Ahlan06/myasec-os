"""Boot the live ISO on one virtual hardware configuration and report what was seen.

python3 tests/compatibility/run.py <configuration> <folder with the ISO and SHA256SUMS>
"""
import base64
import gzip
import json
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import time

from machines import DISK, QEMU, VIRTUALBOX, machine

# Drivers in use, not only present. No serial number, address or host name is reported.
PROBE = r"""
# Ansible refuses to start without UTF-8.
export LC_ALL=C.UTF-8 XDG_RUNTIME_DIR=/run/user/1000 DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/1000/bus
say() { printf 'SEEN_%s=%s\n' "$1" "$2"; }
for i in {1..150}; do
    if busctl --user status org.kde.plasmashell && busctl --user status org.kde.KWin; then break; fi >/dev/null 2>&1
    sleep 2
done
busctl --user status org.kde.plasmashell >/dev/null 2>&1 && say desktop yes || say desktop no
test -d /sys/firmware/efi && say uefi yes || say uefi no
say kernel "$(uname -r)"
say virtualization "$(systemd-detect-virt --vm)"
say processors "$(nproc)"
say memory "$(awk '/^MemTotal/ {print int($2/1024)}' /proc/meminfo)"
for card in /sys/class/drm/card[0-9]; do
    say display "$(basename "$(readlink -f "$card/device/driver")")"
    say resolution "$(cat "$card"-*/modes 2>/dev/null | head -n1)"
    break
done
lsblk -dnbo NAME,TYPE,SIZE | awk '$2=="disk" && $3>40000000000 {print $1, $3; exit}' | { read -r disk size; say disk "$disk"; say disk_gib "$((size/1024**3))"; }
interface=$(ls /sys/class/net | grep -v '^lo$' | head -n1)
test -n "$interface" && say network "$(basename "$(readlink -f "/sys/class/net/$interface/device/driver")")" || say network none
say failed "$(systemctl --failed --no-legend --plain | awk '{print $1}' | paste -sd, | head -c 200)"
up() { cut -d' ' -f1 /proc/uptime; }
use() { top -b -n2 -d12 -w 150 | awk -v t="$1" '/^top/ {n++} n==2 && (/Cpu/ || /kwin|plasmash|kstats|Xwayl/) {print "USE", t, $0}'; }
awk '/model name/ {print "CPU", $0; exit}' /proc/cpuinfo
echo "T desktop $(up)"
python -u /usr/share/myasec/toolbox/verify.py 2>&1 | while IFS= read -r l; do case $l in Checking*|Verif*|*Timeout*) echo "T $(up) $l";; esac; done
echo "T end $(up)"; say tools yes
use idle
t=$(up); aws --version >/dev/null; echo "T aws $t $(up)"
grep -E 'vbox|LOC|CAL' /proc/interrupts | cut -c1-60; sleep 10; grep -E 'vbox|LOC|CAL' /proc/interrupts | cut -c1-60
systemctl --user stop plasma-plasmashell; sleep 6; use no-shell
t=$(up); aws --version >/dev/null; echo "T aws-no-shell $t $(up)"
systemctl --user start plasma-plasmashell; sleep 45; use shell-again
printf 'SEEN:%s\n' done
"""
import os
if os.environ.get("KIND") == "shutdown":
    PROBE = r"""
# Ansible refuses to start without UTF-8.
export LC_ALL=C.UTF-8 XDG_RUNTIME_DIR=/run/user/1000 DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/1000/bus
say() { printf 'SEEN_%s=%s\n' "$1" "$2"; }
for i in {1..150}; do
    if busctl --user status org.kde.plasmashell && busctl --user status org.kde.KWin; then break; fi >/dev/null 2>&1
    sleep 2
done
busctl --user status org.kde.plasmashell >/dev/null 2>&1 && say desktop yes || say desktop no
test -d /sys/firmware/efi && say uefi yes || say uefi no
say kernel "$(uname -r)"
say virtualization "$(systemd-detect-virt --vm)"
say processors "$(nproc)"
say memory "$(awk '/^MemTotal/ {print int($2/1024)}' /proc/meminfo)"
for card in /sys/class/drm/card[0-9]; do
    say display "$(basename "$(readlink -f "$card/device/driver")")"
    say resolution "$(cat "$card"-*/modes 2>/dev/null | head -n1)"
    break
done
lsblk -dnbo NAME,TYPE,SIZE | awk '$2=="disk" && $3>40000000000 {print $1, $3; exit}' | { read -r disk size; say disk "$disk"; say disk_gib "$((size/1024**3))"; }
interface=$(ls /sys/class/net | grep -v '^lo$' | head -n1)
test -n "$interface" && say network "$(basename "$(readlink -f "/sys/class/net/$interface/device/driver")")" || say network none
say failed "$(systemctl --failed --no-legend --plain | awk '{print $1}' | paste -sd, | head -c 200)"
# Each tool has 45 seconds. A slow virtual disk may need a second try, once the files are in memory.
check() { tools=$(python /usr/share/myasec/toolbox/verify.py 2>&1); }
if check; then say tools yes; elif check; then say tools yes; say tools_retry yes; else say tools no; tail -n 12 <<< "$tools"; fi
printf 'SEEN:%s\n' done
"""
KEYS = ("desktop", "uefi", "kernel", "virtualization", "processors", "memory", "display", "resolution",
        "disk", "disk_gib", "network", "failed", "tools", "tools_retry")


def read(output):
    seen = {key: None for key in KEYS}
    for key, value in re.findall(rb"SEEN_([a-z_]+)=([A-Za-z0-9 ._,@:/+-]{0,200})\r*\n", output):
        if key.decode() in seen:
            seen[key.decode()] = value.decode().strip()
    return seen


def problems(seen):
    wrong = [f"{key}: {seen[key]}" for key in ("desktop", "uefi", "tools") if seen[key] != "yes"]
    if seen["disk_gib"] != str(DISK):
        wrong.append(f"disk: {seen['disk']} {seen['disk_gib']} GiB")
    if not seen["display"]:
        wrong.append("no display driver")
    return wrong


def boot(name, folder):
    images = list(folder.glob("myasec-os-*-x86_64.iso"))
    if len(images) != 1:
        raise SystemExit("One ISO is expected")
    subprocess.run(["sha256sum", "-c", "SHA256SUMS"], cwd=folder, check=True)
    out = Path("out")
    out.mkdir(exist_ok=True)
    result = {"configuration": name, "image": images[0].name, "settings": QEMU.get(name) or VIRTUALBOX[name],
              "sha256": (folder / "SHA256SUMS").read_text().split()[0]}
    with tempfile.TemporaryDirectory() as tmp:
        vm = machine(Path(tmp), images[0], name)
        result["hypervisor"] = vm.product()
        start = time.monotonic()
        try:
            vm.start()
            vm.wait("| Live console", 420)
            result["console_s"] = round(time.monotonic() - start, 1)
            time.sleep(2)
            payload = base64.b64encode(gzip.compress(PROBE.encode())).decode()
            if len(payload) > 3500:
                raise ValueError("The probe exceeds the serial line limit")
            vm.send(f"echo {payload} | base64 -d | gzip -d | bash\n")
            result["seen"] = read(vm.wait("SEEN:done", 900))
            result["ready_s"] = round(time.monotonic() - start, 1)
            time.sleep(5)
            vm.picture(out / f"{name}.png")
            # Units that systemd had to kill, with their time since the start of the machine.
            vm.send("(journalctl --user -f -n0 -o short-monotonic | grep --line-buffered -E 'timed out|Stopping|Stopped|Killing' > /dev/ttyS0 &) 2>/dev/null\n")
            time.sleep(2)
            vm.send("systemctl --no-ask-password poweroff || busctl --user call org.kde.Shutdown /Shutdown org.kde.Shutdown logoutAndShutdown\n")
            started = time.monotonic()
            result["shutdown"] = vm.finish()
            result["shutdown_s"] = round(time.monotonic() - started, 1)
            result["shutdown_silences"] = vm.silences
            result["shutdown_killed"] = sorted(set(re.findall(r"([\w@.-]+\.(?:service|scope)): State '[\w-]+' timed out",
                                                              vm.log.decode(errors="replace"))))
            print(*[line.strip()[-170:] for line in vm.log.decode(errors="replace").splitlines()
                    if re.match(r"\s*\[ *\d+\.\d+\] myasec-live systemd", line)], sep="\n")
            wrong = problems(result["seen"])
            result["result"] = "passed" if not wrong and result["shutdown"] else "failed"
            result["problems"] = wrong + ([] if result["shutdown"] else ["shutdown"])
            if True:
                text = re.sub(r"\x1b\[[0-9;?]*[A-Za-z]|\x1b\][^\x07\x1b]*(\x07|\x1b.)", "", vm.log.decode(errors="replace").replace("\r", ""))
                if os.environ.get("KIND") == "shutdown":
                    print("LOGBEGIN", text[text.rindex("SEEN:done"):], "LOGEND", sep="\n")
                else:
                    print(*[l for l in text.splitlines() if re.search(r"^(T |USE |CPU)|vbox|LOC:|CAL:", l)], sep="\n")
        except Exception as error:
            result.update(result="failed", problems=[f"{type(error).__name__}: {error}"])
            try:
                vm.picture(out / f"{name}-failure.png")
            except Exception as other:
                print("No picture:", other)
            print(vm.log[-4000:].decode(errors="replace"))
        finally:
            vm.stop()
            (out / f"{name}.log").write_bytes(vm.log)
    (out / f"{name}.json").write_text(json.dumps(result, indent=2) + "\n")
    print(json.dumps(result, indent=2))
    return result["result"] == "passed"


if __name__ == "__main__":
    if not boot(sys.argv[1], Path(sys.argv[2])):
        raise SystemExit(1)
