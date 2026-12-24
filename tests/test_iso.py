"""Keep the user-visible ISO references aligned with the build and VM tests."""
from pathlib import Path
import unittest

import boot


ROOT = Path(__file__).resolve().parents[1]


class IsoRelease(unittest.TestCase):
    def test_release_references(self):
        self.assertRegex(boot.version, r"^[0-9]+\.[0-9]+(\.[0-9]+)?$")
        title = f"Myasec OS {boot.version} Beta"
        workflow = {line.strip() for line in (ROOT / ".github/workflows/alpha.yml").read_text().splitlines()}
        self.assertIn(f"name: {title}", workflow)
        self.assertIn(f"name: {boot.iso.stem}", workflow)
        self.assertIn(str(boot.iso), workflow)
        guide = (ROOT / "iso/README.md").read_text()
        self.assertIn(title, guide)
        self.assertIn(boot.iso.name, guide)
        recovery = (ROOT / "apps/recovery/web/recovery.js").read_text()
        self.assertIn(f"Myasec OS · {boot.version} Beta", recovery)

    def test_installer_has_no_version_of_its_own(self):
        # overlay.sh fills these files from iso/VERSION when the image is built.
        for name in ("overlay.sh", "build.sh", "show.qml"):
            with self.subTest(name=name):
                self.assertNotRegex((ROOT / "installer" / name).read_text(), r"[0-9.]+ (Alpha|Beta)")
        self.assertIn("@VERSION@", (ROOT / "installer/show.qml").read_text())


if __name__ == "__main__":
    unittest.main()
