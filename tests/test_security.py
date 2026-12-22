"""Non-privileged tests. Guest commands are parsed, never run on the host."""
import subprocess
import unittest

import security


class AppArmor(unittest.TestCase):
    good = b"ARMOR_ENFORCED=42\r\nARMOR_DENIED=0\r\nARMOR_BLOCKED\r\n"

    def test_guest_command(self):
        subprocess.run(["bash", "-n"], input=security.CHECKS, text=True, check=True)

    def test_evidence(self):
        self.assertIn("42 profiles enforced", security.summary(self.good))
        for output in (b"", self.good.replace(b"=42", b"=0"), self.good.replace(b"DENIED=0", b"DENIED=3"),
                       self.good.replace(b"ARMOR_BLOCKED", b""), self.good * 2):
            with self.assertRaises(RuntimeError):
                security.summary(output)


if __name__ == "__main__":
    unittest.main()
