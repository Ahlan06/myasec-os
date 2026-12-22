"""A09. Observe only a disposable VM on a restricted QEMU network."""
import base64
from collections import Counter
import gzip
from pathlib import Path
import re
import struct
import time

from boot import out
from recovery import login

MAC = "52:54:00:00:0a:09"
SNAPLEN = 58  # Ethernet, fixed IPv6 header and transport ports.


def isolated_nic(tmp):
    return ["-netdev", "user,id=a09,restrict=on",
            "-device", f"virtio-net-pci,netdev=a09,mac={MAC}",
            "-object", f"filter-dump,id=a09capture,netdev=a09,file={tmp}/a09.pcap,maxlen={SNAPLEN}"]


# No addresses, command lines or process names leave the guest.
CHECKS = r"""
set -eu -o pipefail
export LC_ALL=C
systemctl is-active --quiet ufw
status=$(ufw status verbose)
grep -q '^Status: active' <<< "$status"
grep -q 'deny (incoming)' <<< "$status"
echo A09_UFW
units=(sshd.service sshd.socket docker.service docker.socket containerd.service named.service libvirtd.service)
if systemctl is-active --quiet "${units[@]}" || systemctl is-enabled --quiet "${units[@]}"; then exit 1; fi
echo A09_UNITS
ip -4 -o addr show scope global | grep -q ' inet 10\.0\.2\.'
echo A09_LEASE
python3 -I - <<'A09_PY'
""" + Path(__file__).with_name("listeners.py").read_text() + """
A09_PY
"""


def check_sockets(output):
    for marker in (b"UFW", b"UNITS", b"LEASE"):
        if b"A09_" + marker not in output:
            raise RuntimeError("A09 failed at " + marker.decode())
    counts = Counter()
    controls = Counter()
    totals = re.findall(rb"A09_CHECKED (\d+)\r*\n", output)
    sockets = re.findall(rb"A09_SOCKET (tcp|udp) (local|bound|control) (\d{1,5})\r*\n", output)
    if totals != [str(len(sockets)).encode()] or output.count(b"A09_SOCKET") != len(sockets):
        raise RuntimeError("Incomplete A09 socket report")
    for proto, scope, port in sockets:
        # Permit local IPC and the DHCP client. UFW alone is not proof of no listener.
        if int(port) == 22 or (scope == b"bound" and not (proto == b"udp" and int(port) in (68, 546))):
            raise RuntimeError(f"Unexpected A09 listener: {proto.decode()}/{int(port)}")
        if scope == b"control":
            controls[proto] += 1
        else:
            counts[scope.decode()] += 1
    if controls != {b"tcp": 1, b"udp": 1}:
        raise RuntimeError("A09 must observe exactly one TCP and one UDP loopback control")
    return counts


def outbound(path):
    """Classify guest transmissions. No host names, addresses or content in results."""
    counts = Counter()
    with path.open("rb") as stream:
        header = stream.read(24)
        if len(header) != 24 or struct.unpack_from("<I", header)[0] != 0xa1b2c3d4 or \
                struct.unpack_from("<II", header, 16) != (SNAPLEN, 1):
            raise ValueError("Invalid A09 Ethernet capture")
        mac = bytes.fromhex(MAC.replace(":", ""))
        while record := stream.read(16):
            if len(record) != 16:
                raise ValueError("Short A09 record")
            size = struct.unpack_from("<I", record, 8)[0]
            if not 14 <= size <= SNAPLEN or len(frame := stream.read(size)) != size:
                raise ValueError("Invalid A09 frame length")
            if frame[6:12] != mac:
                continue
            kind = frame[12:14]
            if kind == b"\x08\x00" and size >= 34 and 0x45 <= frame[14] <= 0x4f:
                proto, offset = frame[23], 14 + (frame[14] & 15) * 4
            elif kind == b"\x86\xdd" and size >= 54:
                proto, offset = frame[20], 54
            else:
                counts["link"] += 1
                continue
            if proto not in (6, 17) or offset + 4 > size:
                counts["other IP"] += 1
                continue
            ports = struct.unpack_from("!HH", frame, offset)
            if kind == b"\x08\x00" and proto == 17 and ports == (68, 67):
                counts["DHCP"] += 1
            elif ports[1] == 53:
                counts["DNS"] += 1
            else:
                counts["TCP" if proto == 6 else "other UDP"] += 1
    if not counts["DHCP"]:
        raise RuntimeError("No guest DHCP request observed in A09")
    return counts


def exercise(guest, tmp, password):
    trace = tmp / "a09.pcap"
    try:
        with guest(tmp, False, snapshot=True, audit=True) as (send, wait, keys, _):
            login(send, wait, keys, password)
            time.sleep(15)
            encoded = base64.b64encode(gzip.compress(CHECKS.encode()))
            send(b"echo " + encoded + b" | base64 -d | gzip -d | sudo -n bash; printf 'A09:%s\\n' done\n")
            sockets = check_sockets(wait(b"A09:done", 45))
            send(b"sudo -n systemctl poweroff\n")
        traffic = outbound(trace)
    finally:
        trace.unlink(missing_ok=True)
    report = ("A09 restricted overlay. UFW denies incoming, SSH and heavy services inactive.\n"
              "Loopback controls observed: TCP and UDP. Both closed after sampling.\n"
              f"Listener counts (excluding controls): {dict(sockets)}\nGuest frame counts: {dict(traffic)}\n"
              "Boot through shutdown, including 15 idle seconds. No payload analysis or AppArmor check.\n")
    (out / "network.txt").write_text(report)
    print(report, flush=True)
