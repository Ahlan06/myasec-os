"""Offline checks for resumable setup. Never modify real KDE settings."""
import json
from pathlib import Path
import sys
import tempfile
import unittest

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "apps/welcome"))
from state import checked, preferences, read, save

catalog = json.loads((root / "packages/toolbox.json").read_text())["profiles"]
sample = dict(page=4, french=True, keyboard="fr", theme="Azur", profiles=["devops", "cloud"])


class Setup(unittest.TestCase):
    def test_journal(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "myasec/welcome.json"
            self.assertEqual(read(path, catalog), {})
            for status in ("draft", "later", "done"):
                save(path, sample, catalog, status)
                self.assertEqual(read(path, catalog), dict(sample, profiles=["cloud", "devops"], status=status))
                self.assertEqual(path.stat().st_mode & 0o777, 0o600)
            path.write_text("{")
            self.assertEqual(read(path, catalog), {})

    def test_scope_and_validation(self):
        self.assertEqual(checked(dict(sample, profiles=["lab", "lab"], extra="ignored"), catalog),
                         dict(sample, profiles=["lab"]))
        for key, value in (("page", -1), ("page", 6), ("page", True), ("french", "fr"),
                           ("profiles", ["unknown"]), ("theme", "other"), ("keyboard", "bad")):
            with self.assertRaises(ValueError):
                checked(dict(sample, **{key: value}), catalog)

    def test_locales_and_keyboard(self):
        entries = preferences(sample)
        self.assertIn(("plasma-localerc", "Formats", "LANG", "fr_FR.UTF-8"), entries)
        self.assertIn(("kxkbrc", "Layout", "LayoutList", "fr"), entries)
        existing = preferences(dict(sample, french=False, keyboard="keep"))
        self.assertEqual({e[0] for e in existing}, {"plasma-localerc"})
        self.assertIn(("plasma-localerc", "Formats", "LANG", "en_US.UTF-8"), existing)


if __name__ == "__main__":
    unittest.main()
