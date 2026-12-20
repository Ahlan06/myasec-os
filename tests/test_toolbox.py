"""Exercise the same package resolver used by the GUI, ISO and sudo helper."""
from pathlib import Path
import json
import sys
import unittest

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "apps/toolbox"))
from catalog import load, resolve

data = load(root / "packages/toolbox.json")


class Catalog(unittest.TestCase):
    def test_web_preview(self):
        from frontend import render
        tools = json.loads((root / "apps/toolbox/tools.json").read_text())
        self.assertEqual(len(tools), len({row[2] for row in tools}))
        self.assertEqual({row[0] for row in tools}, {"cyber", "devops", "cloud", "workspace"})
        html = render({"native": False, "groups": data}, None)
        self.assertNotIn("qrc:///qtwebchannel/", html)
        self.assertNotIn("/*CONFIG*/", html)
        self.assertIn("wireshark-qt", html)
        self.assertNotIn("https://", html)

    def test_base(self):
        packages = set(resolve(data["base"], data["base"]))
        self.assertTrue({"aws-cli-v2", "azure-cli", "google-cloud-cli", "docker", "kubectl",
                         "opentofu", "wireshark-qt", "wireshark-cli"} <= packages)
        self.assertFalse(packages & set(resolve(data["profiles"], data["profiles"])))

    def test_profiles(self):
        profiles = data["profiles"]
        self.assertEqual(set(profiles), {"cyber", "blue", "devops", "cloud", "devsecops", "developer", "lab"})
        selected = resolve(profiles, ["cyber", "blue", "cyber"])
        self.assertEqual(selected.count("clamav"), 1)
        self.assertEqual(selected, sorted(set(profiles["blue"] + profiles["cyber"])))
        for invalid in [[], ["cloud", "--noconfirm"], ["unknown"], ["../devops"]]:
            with self.assertRaises(ValueError):
                resolve(profiles, invalid)


if __name__ == "__main__":
    unittest.main()
