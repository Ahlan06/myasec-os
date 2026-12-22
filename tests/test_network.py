"""Non-privileged A09 tests with synthetic headers only."""
from contextlib import contextmanager, redirect_stdout
from io import StringIO
from pathlib import Path
import struct
import subprocess
import tempfile
import unittest

import listeners
import network


def frame(src=68, dest=67, proto=17, ipv6=False, outgoing=True):
    mac = bytes.fromhex(network.MAC.replace(":", "")) if outgoing else bytes(6)
    packet = bytearray(network.SNAPLEN)
    packet[6:12] = mac
    if ipv6:
        packet[12:14] = b"\x86\xdd"
        packet[20] = proto
        offset = 54
    else:
        packet[12:14] = b"\x08\x00"
        packet[14] = 0x45
        packet[23] = proto
        offset = 34
    struct.pack_into("!HH", packet, offset, src, dest)
    return struct.pack("<IIII", 0, 0, len(packet), len(packet)) + packet


HEADER = struct.pack("<IHHIIII", 0xa1b2c3d4, 2, 4, 0, 0, network.SNAPLEN, 1)
PREFIX = b"A09_UFW\r\nA09_UNITS\r\nA09_LEASE\r\n"
TCP = "tcp LISTEN 0 1 127.0.0.1:41234 0.0.0.0:*"
UDP = "udp UNCONN 0 0 127.0.0.1:45678 0.0.0.0:*"


def sample(*rows):
    output = StringIO()
    with redirect_stdout(output):
        listeners.report(rows, 41234, 45678)
        print("A09_CHECKED", len(rows))
    return PREFIX + output.getvalue().replace("\n", "\r\n").encode()


class Network(unittest.TestCase):
    def test_isolated_guest(self):
        subprocess.run(["bash", "-n"], input=network.CHECKS, text=True, check=True)
        args = network.isolated_nic(Path("/tmp"))
        self.assertIn("user,id=a09,restrict=on", args)
        self.assertNotIn("fwd", " ".join(args))

    def test_control_ports(self):
        self.assertEqual(network.check_sockets(sample(TCP, UDP)), {})
        for rows in ((), (TCP,), (UDP,), (TCP, TCP, UDP), (TCP, UDP, UDP),
                     (TCP.replace("41234", "41235"), UDP),
                     (TCP, UDP.replace("127.0.0.1", "127.0.0.2"))):
            with self.subTest(rows=rows), self.assertRaisesRegex(RuntimeError, "loopback control"):
                network.check_sockets(sample(*rows))

    def test_listeners(self):
        output = sample(TCP, UDP, "udp UNCONN 0 0 0.0.0.0%eth0:68 0.0.0.0:*",
                        "tcp LISTEN 0 1 [::1]:631 [::]:*", "udp UNCONN 0 0 [::]:546 [::]:*")
        self.assertNotIn(b"127.0.0.1", output)
        self.assertNotIn(b"eth0", output)
        self.assertEqual(network.check_sockets(output), {"bound": 2, "local": 1})
        for row in ("tcp LISTEN 0 1 *:80 *:*", "tcp LISTEN 0 1 127.0.0.1:22 0.0.0.0:*",
                    "udp UNCONN 0 0 [::]:9999 [::]:*", TCP.replace("127.0.0.1", "0.0.0.0")):
            with self.subTest(row=row), self.assertRaisesRegex(RuntimeError, "Unexpected A09"):
                network.check_sockets(sample(TCP, UDP, row))

    def test_incomplete_report(self):
        valid = sample(TCP, UDP)
        for marker in (b"A09_UFW", b"A09_UNITS", b"A09_LEASE", b"A09_CHECKED"):
            with self.assertRaises(RuntimeError):
                network.check_sockets(valid.replace(marker, b""))
        for raw in (valid + b"A09_SOCKET truncated", valid.replace(b"CHECKED 2", b"CHECKED 3")):
            with self.assertRaisesRegex(RuntimeError, "Incomplete"):
                network.check_sockets(raw)
        for row in ("tcp LISTEN", TCP.replace("41234", "65536"), UDP.replace("udp", "other")):
            with self.assertRaises(ValueError):
                sample(row)

    def test_passive_capture(self):
        with tempfile.TemporaryDirectory() as name:
            path = Path(name) / "trace"
            path.write_bytes(HEADER + frame() + frame(outgoing=False) + frame(dest=53) +
                             frame(dest=443, proto=6, ipv6=True))
            self.assertEqual(network.outbound(path), {"DHCP": 1, "DNS": 1, "TCP": 1})
            for raw in (b"", HEADER, HEADER + frame(outgoing=False), HEADER + frame()[:-1],
                        HEADER + frame() + b"x"):
                path.write_bytes(raw)
                with self.assertRaises((ValueError, RuntimeError)):
                    network.outbound(path)

    def test_trace_removed_on_error(self):
        @contextmanager
        def fail(tmp, installing, snapshot, audit):
            self.assertEqual((installing, snapshot, audit), (False, True, True))
            (tmp / "a09.pcap").write_bytes(HEADER)
            raise RuntimeError("guest failed")
            yield

        with tempfile.TemporaryDirectory() as name:
            temp = Path(name)
            with self.assertRaisesRegex(RuntimeError, "guest failed"):
                network.exercise(fail, temp, "synthetic")
            self.assertFalse((temp / "a09.pcap").exists())


if __name__ == "__main__":
    unittest.main()
