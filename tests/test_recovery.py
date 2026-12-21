"""Non-privileged tests of the recovery boundaries. No actual mount or disk access."""
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "apps/recovery"))
import agent


class Recovery(unittest.TestCase):
    def setUp(self):
        self.uuid = "12345678-0000-0000-0000-123456789012"
        self.disk = dict(path="/dev/vda", type="disk", pttype="gpt", ro=False, mountpoints=[None],
                         children=[dict(path="/dev/vda1", type="part", fstype="vfat",
                                        ro=False, mountpoints=[None]),
                                   dict(path="/dev/vda2", type="part", fstype="btrfs", uuid=self.uuid,
                                        ro=False, mountpoints=[None])])

    def test_device(self):
        self.assertEqual(agent.identify([self.disk]), ("/dev/vda2", self.uuid))
        for disks in ([], [self.disk, self.disk], [dict(self.disk, ro=True)],
                      [dict(self.disk, pttype="dos")], [dict(self.disk, path="/dev/loop0")]):
            with self.assertRaises(agent.Refused):
                agent.identify(disks)

    def test_in_use(self):
        for field in ({"ro":True}, {"mountpoints":["/"]}, {"children":[{}]}, {"fstype":"ext4"}):
            second = dict(self.disk["children"][1], **field)
            with self.assertRaises(agent.Refused):
                agent.identify([dict(self.disk, children=[self.disk["children"][0], second])])

    def test_names_and_symlinks(self):
        with tempfile.TemporaryDirectory() as d:
            base=Path(d)
            name=agent.new_point(base,"manual").name
            (base / name).mkdir()
            (base / ".partial").mkdir()
            (base / name.replace("manual","previous")).symlink_to(base)
            self.assertEqual(agent.points(base), [name])
            with self.assertRaises(agent.Refused):
                agent.checked_path(base, name.replace("manual","previous"), True)
            for s in ("../@", "/etc", name+"/system", name+"\n", None):
                with self.assertRaises(agent.Refused):
                    agent.source(base, s, self.uuid)

    def test_stale_or_unconfirmed_never_mounts_writable(self):
        info = dict(device="/dev/vda2", uuid=self.uuid, serial="1")
        with patch.object(agent, "target", return_value=info) as target, \
                patch.object(agent, "volume") as volume, patch.object(agent, "source"):
            for extra in ({}, dict(confirm=1,target=info), dict(confirm=True, target={})):
                with self.assertRaises(agent.Refused):
                    agent.live_request(dict(action="restore", **extra))
            target.side_effect=[info,dict(info,serial="2")]
            with self.assertRaises(agent.Refused):
                agent.live_request(dict(action="restore",confirm=True,target=info,point="id"))
            self.assertTrue(all(not c.args[1] for c in volume.call_args_list))

    def test_storage_guard(self):
        with patch.object(agent.shutil, "disk_usage") as usage:
            usage.return_value.free = agent.RESERVE - 1
            with self.assertRaisesRegex(agent.Refused, "space"):
                agent.check_space("/")
            usage.return_value.free += 1
            agent.check_space("/")

    def test_read_only_required(self):
        with tempfile.TemporaryDirectory() as d:
            top = Path(d)
            point = agent.new_point(top/"@snapshots","manual")
            point.mkdir(mode=0o700,parents=True)
            with patch.object(agent,"subvolume"), patch.object(agent,"run",return_value="ro=false"):
                with self.assertRaisesRegex(agent.Refused, "incomplete"):
                    agent.source(top,point.name,self.uuid)

    def test_live_and_installed_separation(self):
        with patch.object(agent, "LIVE") as live:
            live.exists.return_value=True
            with self.assertRaises(agent.Refused):
                agent.snapshot("manual")
            live.exists.return_value=False
            with self.assertRaises(agent.Refused):
                agent.target()


if __name__ == "__main__":
    unittest.main()
