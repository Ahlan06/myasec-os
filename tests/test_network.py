"""Non-privileged A09 tests with synthetic headers only."""
from contextlib import contextmanager
from pathlib import Path
import struct
import subprocess
import tempfile
import unittest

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
OK = b"A09_UFW\r\nA09_UNITS\r\nA09_LEASE\r\nA09_CHECKED\r\n"


class Network(unittest.TestCase):
    def test_isolated_guest(self):
        subprocess.run(["bash", "-n"], input=network.CHECKS, text=True, check=True)
        args = network.isolated_nic(Path("/tmp"))
        self.assertIn("user,id=a09,restrict=on", args)
        self.assertNotIn("fwd", " ".join(args))

    def test_listeners(self):
        self.assertEqual(network.check_sockets(OK + b"A09_SOCKET udp bound 68\r\n"
                                               b"A09_SOCKET tcp local 631\r\n"),
                         {"bound": 1, "local": 1})
        for raw in (OK.replace(b"A09_UFW", b""), OK.replace(b"A09_UNITS", b""),
                    OK.replace(b"A09_LEASE", b""), OK + b"A09_SOCKET tcp bound 80\r\n",
                    OK + b"A09_SOCKET truncated",
                    OK + b"A09_SOCKET tcp local 22\n", OK + b"A09_SOCKET udp bound 9999\n"):
            with self.assertRaises(RuntimeError):
                network.check_sockets(raw)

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
