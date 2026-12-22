"""Non-privileged tests. Guest commands are parsed, never run on the host."""
import subprocess
import unittest

import updates


class Updates(unittest.TestCase):
    before = (b"PACMAN_OLD=7.3.8.arch1-1\r\nPACMAN_BLOCKED=1610612736\r\n"
              b"PACMAN_UPGRADED=7.3.9.arch1-1\r\nPACMAN_REMOVED\r\n")
    boot = b"PACMAN_BOOT=7.3.9-arch1-1\r\nPACMAN_VERSION=7.3.9.arch1-1\r\n"

    def test_guest_commands(self):
        for body in (updates.TRANSACTION, updates.REBOOT):
            subprocess.run(["bash", "-n"], input=body, text=True, check=True)
            sent = []
            updates.run_guest(sent.append, lambda marker, timeout: b"", body, b"check")
            self.assertLess(len(sent[0]), 4096)
            self.assertNotIn(b"A08:check", sent[0])

    def test_report_filters_unrelated_serial_text(self):
        result = updates.report(self.before, self.boot + b"unrelated user data")
        self.assertIn("7.3.8.arch1-1 -> 7.3.9.arch1-1", result)
        self.assertNotIn("unrelated", result)

    def test_rejects_missing_or_inconsistent_evidence(self):
        for before in (self.before.replace(b"1610612736", b"2147483648"),
                       self.before.replace(b"7.3.8", b"7.3.9"),
                       self.before.replace(b"PACMAN_REMOVED", b""), self.before * 2):
            with self.assertRaises(RuntimeError):
                updates.report(before, self.boot)
        with self.assertRaises(RuntimeError):
            updates.report(self.before, self.boot.replace(b"7.3.9", b"7.3.8"))


if __name__ == "__main__":
    unittest.main()
