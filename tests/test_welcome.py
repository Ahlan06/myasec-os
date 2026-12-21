"""Offline checks for resumable setup. Never modify real KDE settings."""
import json
from pathlib import Path
import sys
import tempfile
import unittest

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "apps/welcome"))
from devices import access_points
from state import ADVANCED, ROUTES, checked, preferences, read, save, set_zone

catalog = json.loads((root / "packages/toolbox.json").read_text())["profiles"]
sample = dict(mode="express", page="profiles", french=True, keyboard="fr", theme="Azur",
              profiles=["devops", "cloud"])


class Setup(unittest.TestCase):
    def test_journal(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "myasec/welcome.json"
            self.assertEqual(read(path, catalog), {})
            for mode, route in ROUTES.items():
                for step in route:
                    for status in ("draft", "later"):
                        record = dict(sample, mode=mode, page=step)
                        save(path, record, catalog, status)
                        self.assertEqual(read(path, catalog), dict(checked(record, catalog), status=status))
                        self.assertEqual(path.stat().st_mode & 0o777, 0o600)
            save(path, dict(sample, page="review"), catalog, "done")
            self.assertEqual(read(path, catalog), {"status": "done"})
            save(path, dict(sample, page="review", mode="custom", remember=True), catalog, "done")
            self.assertEqual(read(path, catalog)["mode"], "custom")
            path.write_text("{")
            self.assertEqual(read(path, catalog), {})

    def test_migration(self):
        legacy = dict(sample, page=4)
        legacy.pop("mode")
        self.assertEqual(checked(legacy, catalog), dict(ADVANCED, **sample) | {"mode": "custom"})

    def test_scope_and_validation(self):
        self.assertEqual(checked(dict(sample, profiles=["lab", "lab"], extra="ignored",
                                      zone="Europe/Paris", remember=True), catalog),
                         dict(sample, profiles=["lab"]))
        for key, value in (("page", -1), ("page", "region"), ("page", True), ("french", "fr"),
                           ("profiles", ["unknown"]), ("theme", "other"), ("keyboard", "bad"),
                           ("mode", "other")):
            with self.assertRaises(ValueError):
                checked(dict(sample, **{key: value}), catalog)
        for value in ("etc/localtime", "../UTC", "UTC; echo test", 123):
            with self.assertRaises(ValueError):
                checked(dict(sample, mode="custom", zone=value), catalog)

    def test_locales_and_keyboard(self):
        entries = preferences(sample)
        self.assertIn(("plasma-localerc", "Formats", "LANG", "fr_FR.UTF-8"), entries)
        self.assertIn(("kxkbrc", "Layout", "LayoutList", "fr"), entries)
        existing = preferences(dict(sample, french=False, keyboard="keep"))
        self.assertEqual({e[0] for e in existing}, {"plasma-localerc"})
        self.assertIn(("plasma-localerc", "Formats", "LANG", "en_US.UTF-8"), existing)
        entries = preferences(checked(dict(sample, mode="custom", region="en_US"), catalog))
        self.assertIn(("plasma-localerc", "Formats", "LC_TIME", "en_US.UTF-8"), entries)

    def test_other_system_language_is_kept(self):
        for system in ("de_DE.UTF-8", "ja_JP.UTF-8", "pt_BR.UTF-8"):
            files = {(file, group) for file, group, _, _ in preferences(sample, system)}
            self.assertNotIn(("plasma-localerc", "Translations"), files)
            self.assertNotIn(("plasma-localerc", "Formats"), files)
        for system in ("", "C", "en_GB.UTF-8", "fr_BE.UTF-8"):
            keys = [key for _, _, key, _ in preferences(sample, system)]
            self.assertIn("LANGUAGE", keys)

    def test_zone(self):
        with tempfile.TemporaryDirectory() as tmp:
            config = Path(tmp)
            path = config / "plasma-workspace/env/90-myasec-timezone.sh"
            set_zone(config, "Europe/Paris")
            set_zone(config, "")
            self.assertEqual(path.read_text(), "export TZ='Europe/Paris'\n")
            set_zone(config, "system")
            self.assertFalse(path.exists())

    def test_wifi(self):
        networks = access_points(b"10:Guest\n75:Lab:1\n80:Guest\n90:\ninvalid\n")
        self.assertEqual(networks, [dict(name="Guest", signal=80), dict(name="Lab:1", signal=75)])


if __name__ == "__main__":
    unittest.main()
