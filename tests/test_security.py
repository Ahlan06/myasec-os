"""Non-privileged tests. Guest commands are parsed, never run on the host."""
import subprocess
import unittest

import security


class AppArmor(unittest.TestCase):
    good = b"ARMOR_ENFORCED=42\r\nARMOR_FUSE\r\nARMOR_DENIED=0\r\nARMOR_BLOCKED\r\n"

    def test_guest_command(self):
        subprocess.run(["bash", "-n"], input=security.CHECKS, text=True, check=True)

    def test_evidence(self):
        self.assertIn("42 profiles enforced", security.summary(self.good))
        for output in (b"", self.good.replace(b"=42", b"=0"), self.good.replace(b"DENIED=0", b"DENIED=3"),
                       self.good.replace(b"ARMOR_BLOCKED", b""), self.good.replace(b"ARMOR_FUSE", b""),
                       self.good * 2):
            with self.assertRaises(RuntimeError):
                security.summary(output)

    def test_only_the_known_denials_are_accepted(self):
        line = ('audit: type=1400 audit(1.1:9): apparmor="DENIED" operation="capable" class="cap" '
                'profile="%s" pid=9 comm="x" capability=1  capname="%s"')
        lines = [line % pair for pair in (("fusermount3", "dac_override"), ("fusermount3", "setuid"),
                                          ("fusermount3", "sys_ptrace"), ("lsof", "setuid"))]
        mount = 'apparmor="DENIED" operation="mount" class="mount" profile="%s" name="%s" pid=9 comm="x"'
        lines += [mount % pair for pair in (("fusermount3", "/x/"), ("lsof", "/"), ("fusermount3", "/"))]
        functions = security.CHECKS[security.CHECKS.index("denials() {"):security.CHECKS.index("before=")]
        fake = "set -euo pipefail\njournalctl() { printf '%s\\n' \"$LINES_\"; }\n"
        for given, count in ((lines, "4"), (lines[:2] + lines[-1:], "0")):
            result = subprocess.run(["bash", "-c", fake + functions + "denied"], capture_output=True,
                                    text=True, check=True, env={"PATH": "/usr/bin:/bin", "LINES_": "\n".join(given)})
            self.assertEqual(result.stdout.split()[-1], count)
            self.assertEqual(result.stdout.count("ARMOR_LOG"), int(count))


if __name__ == "__main__":
    unittest.main()
