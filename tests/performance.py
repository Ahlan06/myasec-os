"""0.7 Beta. Time and resources of the base system, offline, on disposable QEMU guests.

The figures describe one virtual machine on one runner. They are evidence, not a limit: only a
missing or impossible figure fails the run.
"""
import base64
import gzip
import json
import re
from statistics import median
import time

from boot import iso, kvm_available, out, version

BOOTS = 3
IDLE = 60
SAMPLE = 30

# Memory and CPU come first, in the shell, before the tools below add their own weight.
RESOURCES = r"""
export LC_ALL=C
sleep IDLE
awk '/^(MemTotal|MemAvailable|SwapTotal):/ {print "PERF_" $1 "=" $2}' /proc/meminfo | tr -d :
cpu() { awk '/^cpu / {print $2+$3+$4+$7+$8+$9, $2+$3+$4+$5+$6+$7+$8+$9}' /proc/stat; }
before=$(cpu); sleep SAMPLE; after=$(cpu)
echo "$before $after" | awk '{printf "PERF_CpuBusy=%.2f\n", 100*($3-$1)/($4-$2)}'
unit() { systemctl show -p "$2" --value "$1"; }
echo "PERF_Graphical=$(unit graphical.target ActiveEnterTimestampMonotonic)"
echo "PERF_Userspace=$(systemctl show -p UserspaceTimestampMonotonic --value)"
echo "PERF_DiskUsed=$(df -B1 --output=used / | tail -1 | tr -d ' ')"
echo "PERF_Packages=$(pacman -Qq | wc -l)"
echo "PERF_Processes=$(ps -e --no-headers | wc -l)"
python3 -I - <<'PY'
from collections import Counter
from pathlib import Path
import re
total = Counter()
for item in Path("/proc").glob("[0-9]*"):
    try:
        name = (item / "comm").read_text().strip()
        found = re.search(r"^Pss:\s+(\d+)", (item / "smaps_rollup").read_text(), re.M)
    except OSError:
        continue
    if found:
        total[re.sub(r"[^A-Za-z0-9._+-]", "_", name)] += int(found[1])
for name, size in total.most_common(10):
    print("PERF_TOP", name, size)
PY
""".replace("IDLE", str(IDLE)).replace("SAMPLE", str(SAMPLE))

LABELS = ("MemTotal", "MemAvailable", "SwapTotal", "CpuBusy", "Graphical", "Userspace",
          "DiskUsed", "Packages", "Processes")


class Timeline:
    """Host clock, from the start of one virtual machine."""

    def __init__(self):
        self.start = time.monotonic()
        self.marks = {}

    def mark(self, name):
        self.marks[name] = round(time.monotonic() - self.start, 1)


def resources(output):
    values = {}
    for label in LABELS:
        found = re.findall(rb"PERF_" + label.encode() + rb"=(\d{1,15}(?:\.\d{1,3})?)\r*\n", output)
        if len(found) != 1:
            raise RuntimeError(f"Missing or ambiguous measurement: {label}")
        values[label] = float(found[0])
    top = re.findall(rb"PERF_TOP ([A-Za-z0-9._+-]{1,32}) (\d{1,10})\r*\n", output)
    if not 0 < values["MemAvailable"] < values["MemTotal"] or values["CpuBusy"] > 100 or not top:
        raise RuntimeError("Impossible measurement")
    if not 0 < values["Userspace"] < values["Graphical"]:
        raise RuntimeError("Impossible boot timestamps")
    return {
        "memory_used_mib": round((values["MemTotal"] - values["MemAvailable"]) / 1024),
        "memory_total_mib": round(values["MemTotal"] / 1024),
        "swap_mib": round(values["SwapTotal"] / 1024),
        "cpu_busy_percent": values["CpuBusy"],
        "kernel_to_graphical_s": round(values["Graphical"] / 1e6, 1),
        "disk_used_gib": round(values["DiskUsed"] / 1024**3, 2),
        "packages": int(values["Packages"]),
        "processes": int(values["Processes"]),
        "largest_mib": {name.decode(): round(int(size) / 1024) for name, size in top},
    }


def summary(name, boots):
    values = [boot[name] for boot in boots]
    return median(values), min(values), max(values)


def report(data):
    boots = data["boots"]

    def line(label, name, unit):
        middle, low, high = summary(name, boots)
        return f"{label}: {middle:g} {unit} (from {low:g} to {high:g})\n"

    return (
        f"Myasec OS {data['version']} on QEMU x86-64 UEFI, {data['accelerator']}, 2 vCPU, "
        f"{boots[0]['memory_total_mib']} MiB seen by the guest, VirtIO disk, no network.\n"
        f"Runner processor: {data['processor']}\n"
        f"ISO: {data['iso_gib']} GiB\n\n"
        f"Live ISO, power on to console: {data['live']['console']} s, to desktop: {data['live']['desktop']} s\n"
        f"Installation, from the confirmation to the end: {data['installation_s']} s\n\n"
        f"Installed system, {len(boots)} boots, median and range\n"
        + line("Power on to login prompt, GRUB delay included", "login_s", "s")
        + line("Kernel start to graphical target", "kernel_to_graphical_s", "s")
        + line("Password to desktop", "desktop_s", "s")
        + line(f"Memory in use, {IDLE} s after the desktop", "memory_used_mib", "MiB")
        + line(f"Processor busy, over {SAMPLE} s", "cpu_busy_percent", "%")
        + f"Disk in use, Btrfs compressed: {boots[-1]['disk_used_gib']} GiB for {boots[-1]['packages']} packages\n"
        + "Largest memory shares: "
        + ", ".join(f"{name} {size} MiB" for name, size in boots[-1]["largest_mib"].items()) + "\n")


def processor():
    with open("/proc/cpuinfo", encoding="utf-8") as info:
        found = re.search(r"^model name\s*:\s*(.+)$", info.read(), re.M)
    return found[1] if found else "unknown"


def measure(guest, tmp, password):
    # A discarded overlay: the measurements never change the installed disk.
    timeline = Timeline()
    with guest(tmp, False, snapshot=True) as (send, wait, keys, _):
        wait(b"login:", 300)
        timeline.mark("login")
        send(b"tester\n")
        wait(b"Password:", 20)
        send(password.encode() + b"\n")
        wait(b"tester@myasec", 30)
        # Leave the login screen the time to draw its password field.
        send(b"until systemctl is-active --quiet graphical.target; do sleep .2; done; sleep 6; printf 'PERF:%s\\n' greeter\n")
        wait(b"PERF:greeter", 90)
        send(b"until busctl --user status org.kde.plasmashell >/dev/null 2>&1; do sleep .2; done; printf 'PERF:%s\\n' desktop\n")
        keys(*password)
        entered = time.monotonic()
        keys("ret")
        wait(b"PERF:desktop", 150)
        desktop = round(time.monotonic() - entered, 1)
        send(b"sudo -k; sudo -p 'Admin %u: ' -v && echo PERF:$(id -un):sudo\n")
        wait(b"Admin tester: ", 60)
        send(password.encode() + b"\n")
        wait(b"PERF:tester:sudo", 60)
        encoded = base64.b64encode(gzip.compress(("set -euo pipefail\n" + RESOURCES).encode()))
        if len(encoded) > 3500:
            raise ValueError("Measurements exceed the serial line limit")
        send(b"echo " + encoded + b" | base64 -d | gzip -d | sudo -n bash -e; printf 'PERF:%s\\n' measured\n")
        sample = resources(wait(b"PERF:measured", IDLE + SAMPLE + 60))
        send(b"sudo -n systemctl poweroff\n")
    return {"login_s": timeline.marks["login"], "desktop_s": desktop, **sample}


def exercise(guest, tmp, password, live, installation):
    data = {
        "version": version,
        "accelerator": "KVM" if kvm_available() else "TCG emulation",
        "processor": processor(),
        "iso_gib": round(iso.stat().st_size / 1024**3, 2),
        "live": live, "installation_s": installation,
        "boots": [measure(guest, tmp, password) for _ in range(BOOTS)],
    }
    text = report(data)
    (out / "performance.json").write_text(json.dumps(data, indent=2) + "\n")
    (out / "performance.txt").write_text(text)
    print(text, flush=True)
