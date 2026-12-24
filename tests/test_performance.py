"""Non-privileged tests. Guest commands are parsed, never run on the host."""
import subprocess
import unittest

import performance


class Performance(unittest.TestCase):
    sample = (b"PERF_MemTotal=4000000\r\nPERF_MemAvailable=2976000\r\nPERF_SwapTotal=0\r\nPERF_CpuBusy=1.25\r\n"
              b"PERF_Graphical=9500000\r\nPERF_Userspace=2500000\r\nPERF_DiskUsed=8589934592\r\n"
              b"PERF_Packages=900\r\nPERF_Processes=180\r\nPERF_TOP plasmashell 307200\r\nPERF_TOP kwin_wayland 204800\r\n")

    def test_guest_commands(self):
        subprocess.run(["bash", "-n"], input=performance.RESOURCES, text=True, check=True)
        self.assertIn("sleep 60\n", performance.RESOURCES)
        self.assertNotIn("SAMPLE", performance.RESOURCES)

    def test_values(self):
        values = performance.resources(self.sample)
        self.assertEqual(values["memory_used_mib"], 1000)
        self.assertEqual(values["kernel_to_graphical_s"], 9.5)
        self.assertEqual(values["disk_used_gib"], 8)
        self.assertEqual(values["largest_mib"], {"plasmashell": 300, "kwin_wayland": 200})

    def test_missing_or_impossible(self):
        for raw in (b"", self.sample * 2, self.sample.replace(b"PERF_Packages=900\r\n", b""),
                    self.sample.replace(b"=2976000", b"=9976000"), self.sample.replace(b"=1.25", b"=101"),
                    self.sample.replace(b"=9500000", b"=1500000"), self.sample.replace(b"PERF_TOP", b"TOP")):
            with self.assertRaises(RuntimeError):
                performance.resources(raw)

    def test_report(self):
        boots = [{"login_s": s, "desktop_s": 4.0, **performance.resources(self.sample)} for s in (20.0, 30.0, 22.0)]
        text = performance.report({"version": "0.7.0", "accelerator": "KVM", "processor": "Example", "iso_gib": 2.6,
                                   "live": {"console": 30, "desktop": 45}, "installation_s": 80, "boots": boots})
        self.assertIn("22 s (from 20 to 30)", text)
        self.assertIn("1000 MiB", text)


if __name__ == "__main__":
    unittest.main()
