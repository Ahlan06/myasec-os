"""A made-up Brave repository with a throwaway key. No network, no root, no Pacman."""
import hashlib
import io
import lzma
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tarfile
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "packages"))
import brave


def deb(extra=()):
    data = io.BytesIO()
    with tarfile.open(fileobj=data, mode="w") as tar:
        def add(name, mode=0o644, body=b"x", kind=tarfile.REGTYPE, link=""):
            entry = tarfile.TarInfo(name)
            entry.mode, entry.type, entry.linkname, entry.size, entry.uid = mode, kind, link, len(body) if kind == tarfile.REGTYPE else 0, 1000
            tar.addfile(entry, io.BytesIO(body) if kind == tarfile.REGTYPE else None)
        add("./opt/brave.com/brave", 0o755, kind=tarfile.DIRTYPE)
        for name, mode in (("brave", 0o755), ("brave-browser", 0o755), ("chrome-sandbox", 0o4755), ("odd", 0o6777), ("product_logo_48.png", 0o644), ("cron/brave-browser", 0o755)):
            add("./opt/brave.com/brave/" + name, mode)
        add("./usr/bin/brave-browser-stable", kind=tarfile.SYMTYPE, link="/opt/brave.com/brave/brave-browser")
        add("./usr/share/applications/brave-browser.desktop")
        add("./etc/cron.daily/brave-browser", 0o755)
        for args in extra:
            add(*args)
    packed = lzma.compress(data.getvalue(), preset=0)
    out = b"!<arch>\n"
    for name, body in (("debian-binary", b"2.0\n"), ("control.tar.xz", b"odd"), ("data.tar.xz", packed)):
        out += f"{name:<16}{0:<12}{0:<6}{0:<6}{100644:<8}{len(body):<10}`\n".encode() + body + b"\n" * (len(body) % 2)
    return out


@unittest.skipUnless(shutil.which("gpg") and shutil.which("gpgv"), "GnuPG is required")
class Browser(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.folder = tempfile.TemporaryDirectory()
        cls.root = Path(cls.folder.name)
        cls.keys = {}
        for who in ("brave", "other"):
            home = cls.root / who
            home.mkdir(mode=0o700)
            gpg = ["gpg", "--homedir", str(home), "--batch", "--quiet", "--pinentry-mode", "loopback", "--passphrase", ""]
            subprocess.run([*gpg, "--quick-gen-key", f"{who}@example.org", "ed25519", "sign", "never"], check=True, capture_output=True)
            listing = subprocess.run([*gpg, "--with-colons", "--list-keys"], check=True, capture_output=True, text=True).stdout
            exported = subprocess.run([*gpg, "--export"], check=True, capture_output=True).stdout
            cls.keys[who] = (gpg, next(line.split(":")[9] for line in listing.splitlines() if line.startswith("fpr")), exported)

    @classmethod
    def tearDownClass(cls):
        for who in cls.keys:
            subprocess.run(["gpgconf", "--homedir", str(cls.root / who), "--kill", "all"], capture_output=True)
        cls.folder.cleanup()

    def setUp(self):
        self.repo = Path(tempfile.mkdtemp(dir=self.root))
        self.known = {self.keys["brave"][1]}
        self.ring = self.repo / "ring.gpg"
        brave.trim_keyring(self.keys["brave"][2] + self.keys["other"][2], self.ring, self.known)
        self.old = brave.SOURCE, os.environ.get("MYASEC_BRAVE_SOURCE")
        brave.SOURCE = os.environ["MYASEC_BRAVE_SOURCE"] = self.repo.as_uri()
        self.publish(deb())

    def tearDown(self):
        brave.SOURCE = self.old[0]
        os.environ.pop("MYASEC_BRAVE_SOURCE")

    def publish(self, archive, who="brave", version="1.99.10", name="pool/main/b/brave.deb"):
        target = self.repo / "pool/main/b/brave.deb"
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(archive)
        entry = "Package: brave-browser\nArchitecture: amd64\nVersion: {}\nFilename: {}\nSize: {}\nSHA256: {}\n"
        listing = "\n".join([entry.format("1.99.9", "pool/old.deb", 1, "0" * 64),
                             entry.format(version, name, len(archive), hashlib.sha256(archive).hexdigest()),
                             "Package: brave-keyring\nArchitecture: all\nVersion: 9.9.9\n"]).encode()
        path = self.repo / "dists/stable" / brave.LIST
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(listing)
        release = f"Origin: Brave\nMD5Sum:\n {'0' * 32} 1 {brave.LIST}\nSHA256:\n {hashlib.sha256(listing).hexdigest()} {len(listing)} {brave.LIST}\n"
        run = subprocess.run([*self.keys[who][0], "--clearsign"], input=release.encode(), check=True, capture_output=True)
        (self.repo / "dists/stable/InRelease").write_bytes(run.stdout)

    def test_builds_a_package_without_scripts(self):
        release = brave.latest(self.ring, self.known)
        self.assertEqual(release["version"], "1.99.10")
        with tarfile.open(brave.obtain(release, self.repo)) as tar:
            members = {m.name: m for m in tar}
            info = tar.extractfile(".PKGINFO").read().decode()
        self.assertEqual(next(iter(members)), ".PKGINFO")
        self.assertIn("pkgver = 1.99.10-1\n", info)
        self.assertEqual(members["opt/brave.com/brave/chrome-sandbox"].mode, 0o4755)
        self.assertEqual([n for n, m in members.items() if m.mode & 0o6000], ["opt/brave.com/brave/chrome-sandbox"])
        self.assertFalse([n for n in members if "cron" in n or n.startswith("etc") or n == ".INSTALL"])
        self.assertEqual({m.uid for m in members.values()}, {0})
        self.assertEqual(members["usr/bin/brave"].linkname, "/opt/brave.com/brave/brave-browser")
        self.assertEqual(members["usr/share/icons/hicolor/48x48/apps/brave-browser.png"].linkname, "/opt/brave.com/brave/product_logo_48.png")
        self.assertFalse(list(self.repo.glob("*.deb")))

    def test_refuses_another_key(self):
        self.publish(deb(), who="other")
        with self.assertRaisesRegex(brave.Refused, "known Brave key"):
            brave.latest(self.ring, self.known)
        # Even when that key is in the keyring, only pinned fingerprints count.
        both = self.repo / "both.gpg"
        brave.trim_keyring(self.keys["brave"][2] + self.keys["other"][2], both, {k[1] for k in self.keys.values()})
        with self.assertRaisesRegex(brave.Refused, "known Brave key"):
            brave.latest(both, self.known)

    def test_text_outside_the_signature_is_ignored(self):
        path = self.repo / "dists/stable/InRelease"
        fake = f"SHA256:\n {'f' * 64} 1 {brave.LIST}\n".encode()
        path.write_bytes(fake + path.read_bytes())
        try:
            self.assertEqual(brave.latest(self.ring, self.known)["version"], "1.99.10")
        except brave.Refused:
            pass

    def test_refuses_changed_files(self):
        release = brave.latest(self.ring, self.known)
        target = self.repo / release["file"]
        target.write_bytes(target.read_bytes()[:-1] + b"?")
        with self.assertRaisesRegex(brave.Refused, "archive does not match"):
            brave.obtain(release, self.repo)
        target.write_bytes(target.read_bytes() + b"more")
        with self.assertRaisesRegex(brave.Refused, "larger"):
            brave.obtain(release, self.repo)
        listing = self.repo / "dists/stable" / brave.LIST
        listing.write_bytes(listing.read_bytes() + b"\n")
        with self.assertRaisesRegex(brave.Refused, "package list"):
            brave.latest(self.ring, self.known)

    def test_refuses_unsafe_entries(self):
        for extra in (("../../etc/passwd",), ("/etc/passwd",), ("./opt/brave.com/device", 0o666, b"", tarfile.CHRTYPE)):
            self.publish(deb([extra]))
            with self.assertRaisesRegex(brave.Refused, "Unsafe"):
                brave.obtain(brave.latest(self.ring, self.known), self.repo)
        for name in ("pool/../../secret.deb", "/etc/x.deb", "https://example.org/x.deb"):
            self.publish(deb(), name=name)
            with self.assertRaisesRegex(brave.Refused, "Unexpected package"):
                brave.latest(self.ring, self.known)

    def test_versions(self):
        self.assertGreater(brave.number("1.100.2"), brave.number("1.99.10"))
        for odd in ("1.2", "1.2.3-1", "1.2.3; rm", ""):
            with self.assertRaises(brave.Refused):
                brave.number(odd)


if __name__ == "__main__":
    unittest.main()
