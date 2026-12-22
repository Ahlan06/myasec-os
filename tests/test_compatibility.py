"""Non-privileged tests. The guest probe is parsed, never run on the host."""
from pathlib import Path
import subprocess
import sys
import unittest

sys.path.insert(0, str(Path(__file__).parent / "compatibility"))
import machines
import run

ROOT = Path(__file__).resolve().parents[1]


class Compatibility(unittest.TestCase):
    good = (b"SEEN_desktop=yes\r\nSEEN_uefi=yes\r\nSEEN_tools=yes\r\nSEEN_display=vmwgfx\r\nSEEN_disk=sda\r\n"
            b"SEEN_disk_gib=48\r\nSEEN_failed=\r\n")

    def test_probe(self):
        subprocess.run(["bash", "-n"], input=run.PROBE, text=True, check=True)

    def test_result(self):
        self.assertEqual(run.problems(run.read(self.good)), [])
        for old, new in ((b"desktop=yes", b"desktop=no"), (b"gib=48", b"gib=8"), (b"display=vmwgfx", b"display=")):
            self.assertEqual(len(run.problems(run.read(self.good.replace(old, new)))), 1)
        self.assertTrue(run.problems(run.read(b"")))

    def test_workflow_covers_every_configuration(self):
        workflow = (ROOT / ".github/workflows/compatibility.yml").read_text()
        for name in (*machines.QEMU, *machines.VIRTUALBOX):
            self.assertIn(name, workflow)


if __name__ == "__main__":
    unittest.main()
