"""Non-privileged tests of the recovery boundaries. No actual mount or disk access."""
import os
import subprocess
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "apps/recovery"))
import agent
import recovery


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


class KernelChecks(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.top = Path(tmp.name)
        self.uuid = "12345678-0000-0000-0000-123456789012"
        self.point = agent.new_point(self.top / "@snapshots", "update")
        self.point.mkdir(mode=0o700, parents=True)
        self.root = self.point / "system"
        for folder in ("etc", "boot/grub", "var/lib/pacman/local", "home", ".snapshots"):
            (self.root / folder).mkdir(parents=True)
        (self.root / "etc/myasec-layout").write_text(self.uuid + "\n")
        for file in ("etc/fstab", "boot/initramfs-linux.img", "boot/grub/grub.cfg"):
            (self.root / file).write_text("fixture")
        self.boot = self.root / "boot/vmlinuz-linux"
        self.boot.write_bytes(b"kernel-A")
        self.modules = self.root / "usr/lib/modules"
        self.release = self.modules / "6.18-arch"
        self.release.mkdir(parents=True)
        self.image = self.release / "vmlinuz"
        self.index = self.release / "modules.dep"
        self.image.write_bytes(self.boot.read_bytes())
        self.index.write_text("kernel/example.ko:\n")

    def test_multiple_kernels_require_a_pair_in_one_directory(self):
        other = self.modules / "6.18-lts"
        other.mkdir()
        (other / "vmlinuz").write_bytes(b"kernel-B")
        (other / "modules.dep").write_text("kernel/other.ko:\n")
        agent.verify_system(self.root, self.uuid)
        self.index.write_bytes(b"")
        with self.assertRaisesRegex(agent.Refused, "kernel"):
            agent.verify_system(self.root, self.uuid)
        self.index.unlink()
        with self.assertRaisesRegex(agent.Refused, "kernel"):
            agent.verify_system(self.root, self.uuid)
        self.boot.write_bytes(b"kernel-B")
        agent.verify_system(self.root, self.uuid)

    def test_fallback_kernel_is_optional_but_never_partial(self):
        agent.verify_system(self.root, self.uuid)
        lts = self.modules / "6.18-lts"
        lts.mkdir()
        (lts / "vmlinuz").write_bytes(b"kernel-L")
        (lts / "modules.dep").write_text("kernel/lts.ko:\n")
        boot, initramfs = self.root / "boot/vmlinuz-linux-lts", self.root / "boot/initramfs-linux-lts.img"
        def refused():
            with self.assertRaisesRegex(agent.Refused, "kernel"):
                agent.verify_system(self.root, self.uuid)
        boot.write_bytes(b"kernel-L")
        refused()
        initramfs.write_bytes(b"")
        refused()
        initramfs.write_text("fixture")
        agent.verify_system(self.root, self.uuid)
        (lts / "modules.dep").write_bytes(b"")
        refused()
        (lts / "modules.dep").write_text("kernel/lts.ko:\n")
        boot.unlink()
        refused()
        boot.symlink_to(lts / "vmlinuz")
        refused()
        boot.unlink()
        initramfs.unlink()
        agent.verify_system(self.root, self.uuid)

    def test_empty_missing_or_different_kernel(self):
        for contents in (b"", b"kernel", b"kernel-B", None):
            with self.subTest(contents=contents):
                if contents is None:
                    self.image.unlink()
                else:
                    self.image.write_bytes(contents)
                with self.assertRaisesRegex(agent.Refused, "kernel"):
                    agent.verify_system(self.root, self.uuid)
        self.image.write_bytes(b"")
        self.boot.write_bytes(b"")
        with self.assertRaisesRegex(agent.Refused, "kernel"):
            agent.verify_system(self.root, self.uuid)

    def test_comparison_reaches_last_chunk(self):
        prefix = b"x" * (1024 * 1024)
        self.boot.write_bytes(prefix + b"A")
        self.image.write_bytes(prefix + b"B")
        with self.assertRaisesRegex(agent.Refused, "kernel"):
            agent.verify_system(self.root, self.uuid)

    def test_no_links_out_of_snapshot(self):
        for path in (self.boot, self.image, self.index, self.release, self.modules):
            with self.subTest(path=path):
                outside = path.rename(self.top / "outside")
                path.symlink_to(outside)
                with self.assertRaisesRegex(agent.Refused, "kernel"):
                    agent.verify_system(self.root, self.uuid)
                path.unlink()
                outside.rename(path)

    def test_bad_point_refused_on_read_only_mount(self):
        device = dict(device="/dev/vda2", uuid=self.uuid, serial="1")
        self.image.write_bytes(b"kernel-B")
        with patch.object(agent, "target", return_value=device), \
                patch.object(agent, "volume") as volume, patch.object(agent, "subvolume"), \
                patch.object(agent, "run", return_value="ro=true"), patch.object(agent, "restore") as restore:
            volume.return_value.__enter__.return_value = self.top
            with self.assertRaisesRegex(agent.Refused, "kernel"):
                agent.live_request(dict(action="restore", target=device, confirm=True, point=self.point.name))
            volume.assert_called_once_with(device, False)
            restore.assert_not_called()

    def test_bad_kernel_stops_package_hook_before_snapshot(self):
        self.index.unlink()
        mounts = [self.uuid] + [f"btrfs {self.uuid} /{name}" for name in ("@", "@home", "@snapshots")]
        with patch.object(agent, "LIVE", self.top / "not-live"), \
                patch.object(agent, "STORE", self.root / ".snapshots"), \
                patch.object(agent, "run", side_effect=mounts), \
                patch.object(agent, "Path", side_effect=lambda p: self.root if p == "/" else Path(p)), \
                patch.object(agent, "new_point") as new_point:
            (self.root / ".snapshots/.myasec-v1").write_text(self.uuid)
            with self.assertRaisesRegex(agent.Refused, "kernel"):
                agent.snapshot("update")
            new_point.assert_not_called()

    def test_hook_guidance(self):
        for reason, clue in (("kernel", "modules.dep"), ("space", "2 Gi"), ("layout", "/.snapshots"),
                             ("incomplete", "/etc/fstab"), ("busy", "Recovery"), ("failed", "Recovery")):
            with self.subTest(reason=reason):
                en, fr = agent.update_error(reason).splitlines()
                self.assertIn("blocked", en)
                self.assertIn("bloquée", fr)
                self.assertIn(clue, en)
                self.assertIn(clue, fr)


class ManualAuthorization(unittest.TestCase):
    def test_guest_checks_fit_the_console(self):
        for check in (recovery.FOCUS, recovery.EMPTY, recovery.MANUAL):
            subprocess.run(["bash", "-n"], input=check, text=True, check=True)
            sent = []
            recovery.check_session(sent.append, lambda *args: None, check, "dry-run")
            self.assertLess(len(sent[0]), 4096)

    def simulate(self, failure=None):
        calls, commands = [], []
        def wait(marker, timeout):
            if marker == failure:
                raise RuntimeError("guest check failed")

        def keys(*seq):
            calls.append((seq, recovery.AUTH_IN_PROGRESS))

        def capture(_, name):
            self.assertFalse(recovery.AUTH_IN_PROGRESS)
            calls.append(name)

        with patch.object(recovery, "capture", capture), patch.object(recovery.time, "sleep"), \
                patch.object(recovery, "AUTH_IN_PROGRESS", False):
            if failure:
                with self.assertRaises(RuntimeError):
                    recovery.manual_point(commands.append, wait, keys, "f17a", None)
                self.assertEqual(recovery.AUTH_IN_PROGRESS, failure == b"A08:manual-readonly")
            else:
                recovery.manual_point(commands.append, wait, keys, "f17a", None)
            self.assertNotIn(b"f17a", b"".join(commands))
        return calls

    def test_cancel_then_authenticate(self):
        self.assertEqual(self.simulate(), [
            (("ctrl-n",), False), "recovery-authorization", (("esc",), False),
            (("ctrl-n",), False), (("f", "1", "7", "a", "ret"), True), "recovery-manual"])

    def test_no_password_without_focus_or_successful_cancellation(self):
        for marker in (b"A08:cancel-dialog", b"A08:cancelled", b"A08:empty-after-cancel",
                       b"A08:password-dialog"):
            self.assertNotIn((("f", "1", "7", "a", "ret"), True), self.simulate(marker))

    def test_screenshots_stay_disabled_on_failed_authorization(self):
        self.assertNotIn("recovery-manual", self.simulate(b"A08:manual-readonly"))


class KernelRollback(unittest.TestCase):
    def test_release_from_serial(self):
        self.assertEqual(recovery.kernel_release(
            b"serial console\r\nA08_KERNEL=6.18.6-1-lts\r\nA08:booted-lts\r\n"), "6.18.6-1-lts")
        for raw in (b"", b"A08_KERNEL=\n", b"A08_KERNEL=bad value\n",
                    b"A08_KERNEL=old\nA08_KERNEL=new\n"):
            with self.assertRaises(RuntimeError):
                recovery.kernel_release(raw)

    def test_guest_payloads_fit_serial_console(self):
        for phase in (recovery.UPDATE, recovery.BOOT_LTS, recovery.VERIFY):
            subprocess.run(["bash", "-n"], input=phase, text=True, check=True)
            sent = []
            recovery.script(sent.append, lambda marker, timeout: b"A08_KERNEL=test\n", phase, "dry-run")
            self.assertEqual(len(sent), 1)
            self.assertLess(len(sent[0]), 4096)


if __name__ == "__main__":
    unittest.main()
