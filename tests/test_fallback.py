"""Non-privileged tests. Guest commands are parsed, never run on the host."""
import subprocess
import unittest

import fallback


class Fallback(unittest.TestCase):
    before = b"FALLBACK_DEFAULT=7.3.9-arch1-1\r\n"
    after = b"FALLBACK_LTS=6.18.70-1-lts\r\n"

    def test_guest_commands(self):
        for body in (fallback.SELECT, fallback.BOOTED):
            subprocess.run(["bash", "-n"], input=body, text=True, check=True)
            sent = []
            fallback.run_guest(sent.append, lambda marker, timeout: b"", body, b"check")
            self.assertLess(len(sent[0]), 4096)
            self.assertNotIn(b"A03:check", sent[0])

    def test_evidence(self):
        self.assertIn("6.18.70-1-lts", fallback.report(self.before, self.after))
        for before, after in ((b"", self.after), (self.before, b""), (self.before, self.after * 2),
                              (self.before, b"FALLBACK_LTS=7.3.9-arch1-1\r\n")):
            with self.assertRaises(RuntimeError):
                fallback.report(before, after)


if __name__ == "__main__":
    unittest.main()
