"""The redrawn map of the installer must find the same zones as the original one."""
from pathlib import Path
import sys
import tempfile
import unittest

try:
    from PIL import Image
except ImportError:
    Image = None

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "installer"))


@unittest.skipUnless(Image, "Pillow is not installed")
class TimeZones(unittest.TestCase):
    def test_zone_outline_is_kept(self):
        import timezones
        with tempfile.TemporaryDirectory() as name:
            folder = Path(name)
            sea, land, green, strip = (149, 169, 200), (240, 235, 235), (140, 206, 85, 255), (80, 120, 200, 120)
            background = Image.new("RGB", timezones.SIZE, sea)
            background.paste(land, (100, 50, 400, 250))
            background.save(folder / "bg.png")
            for index in range(37):
                zone = Image.new("RGBA", timezones.SIZE)
                if index == 5:
                    zone.paste(strip, (150, 0, 200, 340))
                    zone.paste(green, (150, 60, 200, 200))
                zone.save(folder / f"timezone_{index}.0.png")
            timezones.redraw(folder)
            zone = Image.open(folder / "timezone_5.0.png")
            alpha = zone.getchannel("A")
            self.assertEqual(alpha.getbbox(), (150, 0, 200, 340))
            self.assertEqual(alpha.crop((150, 60, 200, 200)).getextrema()[1], 255)
            # The ocean strip answers to clicks but shows nothing.
            self.assertEqual(alpha.crop((150, 210, 200, 340)).getextrema(), (1, 1))
            self.assertIsNone(Image.open(folder / "timezone_4.0.png").getchannel("A").getbbox())
            (folder / "timezone_36.0.png").unlink()
            with self.assertRaises(SystemExit):
                timezones.redraw(folder)


if __name__ == "__main__":
    unittest.main()
