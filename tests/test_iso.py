"""Keep the user-visible ISO references aligned with the build and VM tests."""
from pathlib import Path
import unittest

import boot


ROOT = Path(__file__).resolve().parents[1]


class IsoRelease(unittest.TestCase):
    def test_release_references(self):
        self.assertRegex(boot.version, r"^[0-9]+\.[0-9]+\.[0-9]+$")
        title = f"Myasec OS {boot.version} Alpha"
        workflow = {line.strip() for line in (ROOT / ".github/workflows/alpha.yml").read_text().splitlines()}
        self.assertIn(f"name: {title}", workflow)
        self.assertIn(f"name: {boot.iso.stem}", workflow)
        self.assertIn(str(boot.iso), workflow)
        guide = (ROOT / "iso/README.md").read_text()
        self.assertIn(title, guide)
        self.assertIn(boot.iso.name, guide)
        recovery = (ROOT / "apps/recovery/web/recovery.js").read_text()
        self.assertIn(f"Myasec OS · {boot.version} Alpha", recovery)


if __name__ == "__main__":
    unittest.main()
