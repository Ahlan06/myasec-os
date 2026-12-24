#!/usr/bin/python
"""Turn Brave's official signed Debian release into a Pacman package, and keep it current.

Arch has no official Brave package. Trust starts at Brave's repository keys, pinned by fingerprint:
key -> signed InRelease -> checksum of the package list -> checksum of the archive.
Nothing from the archive is executed. Its maintainer scripts and its own update job are left out.
"""
import argparse
import hashlib
import io
import json
import lzma
import os
from pathlib import Path, PurePosixPath
import re
import subprocess
import sys
import tarfile
import tempfile
import time
import urllib.error
import urllib.request

NAME = "myasec-brave"
SOURCE = os.environ.get("MYASEC_BRAVE_SOURCE", "https://brave-browser-apt-release.s3.brave.com")
KEYRING = Path("/usr/share/myasec/brave-keyring.gpg")
# "Brave Linux Release", published at https://brave.com/signing-keys/
KEYS = {"DBF1A116C220B8C7164F98230686B78420038257",
        "B2A3DCA350E67256740DF904DE4EC67BE4B0DCA0",
        "47D32A74E9A9E013A4B4926C68D513D36A73CD96"}
DEPENDS = ("alsa-lib", "gtk3", "libcups", "libxss", "mesa", "nss", "ttf-font", "xdg-utils")
LIST = "main/binary-amd64/Packages"
MEBI = 1024 ** 2
HOME = "opt/brave.com/brave"


class Refused(Exception):
    """The release is not the one Brave signed, or it has an unexpected form."""


def fetch(path, limit, dest=None):
    """Download at most limit bytes. Returns the data, or its SHA-256 when written to dest."""
    if not SOURCE.startswith("https://") and "MYASEC_BRAVE_SOURCE" not in os.environ:
        raise Refused("HTTPS is required")
    total, digest, data = 0, hashlib.sha256(), io.BytesIO() if dest is None else dest
    with urllib.request.urlopen(f"{SOURCE}/{path}", timeout=60) as answer:
        while block := answer.read(MEBI):
            total += len(block)
            if total > limit:
                raise Refused(f"{path} is larger than expected")
            digest.update(block)
            data.write(block)
    return data.getvalue() if dest is None else (total, digest.hexdigest())


def signed(release, keyring, keys=None):
    """Return only the text covered by a valid signature from a pinned key."""
    with tempfile.TemporaryDirectory() as folder:
        text = Path(folder) / "text"
        run = subprocess.run(["gpgv", "--status-fd", "1", "--keyring", str(Path(keyring).resolve()),
                              "--output", str(text)], input=release, capture_output=True)
        # VALIDSIG ends with the fingerprint of the primary key.
        found = re.findall(r"^\[GNUPG:\] VALIDSIG .* ([0-9A-F]{40})$", run.stdout.decode(errors="replace"), re.M)
        if run.returncode or not found or not set(found) <= (keys or KEYS):
            raise Refused("The release is not signed by a known Brave key")
        return text.read_text()


def paragraph(text):
    return dict(line.split(": ", 1) for line in text.splitlines() if ": " in line and not line.startswith(" "))


def number(version):
    if not re.fullmatch(r"\d+(\.\d+){2,3}", version):
        raise Refused(f"Unexpected version: {version[:40]}")
    return tuple(int(part) for part in version.split("."))


def latest(keyring, keys=None):
    release = signed(fetch("dists/stable/InRelease", MEBI), keyring, keys)
    sums = release.split("\nSHA256:", 1)[-1] if "\nSHA256:" in release else ""
    entry = re.search(rf"^ ([0-9a-f]{{64}})\s+(\d+)\s+{re.escape(LIST)}$", sums, re.M)
    if not entry:
        raise Refused("The signed release does not list the packages")
    packages = fetch(f"dists/stable/{LIST}", 32 * MEBI)
    if hashlib.sha256(packages).hexdigest() != entry[1]:
        raise Refused("The package list does not match the signed release")
    found = [p for p in map(paragraph, packages.decode().split("\n\n"))
             if p.get("Package") == "brave-browser" and p.get("Architecture") == "amd64"]
    if not found:
        raise Refused("Brave is missing from the package list")
    best = max(found, key=lambda p: number(p["Version"]))
    if (not re.fullmatch(r"[0-9a-f]{64}", best["SHA256"])
            or not re.fullmatch(r"pool/[\w./+~-]+\.deb", best["Filename"]) or ".." in best["Filename"]):
        raise Refused("Unexpected package entry")
    return {"version": best["Version"], "file": best["Filename"], "size": int(best["Size"]),
            "sha256": best["SHA256"], "source": SOURCE}


def payload(deb):
    """The data.tar.xz member of a Debian archive."""
    with open(deb, "rb") as file:
        if file.read(8) != b"!<arch>\n":
            raise Refused("Not a Debian archive")
        while header := file.read(60):
            if len(header) != 60 or header[58:] != b"`\n":
                raise Refused("Damaged Debian archive")
            name, size = header[:16].decode().strip().rstrip("/"), int(header[48:58])
            if name == "data.tar.xz":
                return lzma.LZMAFile(io.BytesIO(file.read(size)))
            file.seek(size + size % 2, 1)
    raise Refused("Unexpected archive content")


def wanted(member):
    path = PurePosixPath(member.name)
    parts = path.parts
    if path.is_absolute() or ".." in parts or not (member.isreg() or member.isdir() or member.issym()):
        raise Refused(f"Unsafe entry: {member.name}")
    if not parts or parts[0] not in ("opt", "usr"):
        return None
    name = "/".join(parts)
    # Debian's update job, menus and package notes have no use here.
    if name.startswith((f"{HOME}/cron", "usr/share/doc", "usr/share/menu", "usr/share/lintian")):
        return None
    return name


def package(deb, version, folder, stated=None):
    """Write a Pacman package. stated is only for tests of the update."""
    stated = stated or version
    target = Path(folder) / f"{NAME}-{stated}-1-x86_64.pkg.tar"
    now = int(os.environ.get("SOURCE_DATE_EPOCH", time.time()))
    with tarfile.open(fileobj=payload(deb)) as source:
        kept = [(wanted(m), m) for m in source.getmembers()]
    kept = [(name, m) for name, m in kept if name]
    names = {name for name, _ in kept}
    for need in (f"{HOME}/brave", f"{HOME}/brave-browser", f"{HOME}/chrome-sandbox", "usr/share/applications/brave-browser.desktop"):
        if need not in names:
            raise Refused(f"Missing from the archive: {need}")
    links = {f"usr/bin/{name}": f"/{HOME}/brave-browser" for name in ("brave", "brave-browser", "brave-browser-stable")}
    for name in sorted(names):
        if icon := re.fullmatch(rf"{HOME}/product_logo_(\d+)\.png", name):
            links[f"usr/share/icons/hicolor/{icon[1]}x{icon[1]}/apps/brave-browser.png"] = f"/{name}"
    folders = {str(p) for link in links for p in PurePosixPath(link).parents if str(p) != "."} - names
    info = [f"pkgname = {NAME}", f"pkgbase = {NAME}", f"pkgver = {stated}-1",
            "pkgdesc = Brave web browser, from the official signed release", "url = https://brave.com",
            f"builddate = {now}", "packager = Myasec OS <https://github.com/Ahlan06/myasec-os>",
            f"size = {sum(m.size for _, m in kept)}", "arch = x86_64", "license = MPL-2.0",
            *(f"conflict = {other}" for other in ("brave-bin", "brave-browser")),
            *(f"provides = {other}" for other in ("brave-browser",)), *(f"depend = {name}" for name in DEPENDS)]
    with tarfile.open(target, "w", format=tarfile.PAX_FORMAT) as out:
        def add(name, kind=tarfile.REGTYPE, mode=0o644, data=b"", link=""):
            entry = tarfile.TarInfo(name)
            entry.type, entry.mode, entry.size, entry.linkname, entry.mtime = kind, mode, len(data), link, now
            entry.uname = entry.gname = "root"
            out.addfile(entry, io.BytesIO(data))
        add(".PKGINFO", data=("\n".join(info) + "\n").encode())
        for name in sorted(folders):
            add(name, tarfile.DIRTYPE, 0o755)
        with tarfile.open(fileobj=payload(deb)) as source:
            for member in source:
                name = wanted(member)
                if not name or name in links:
                    continue
                member.name, member.uid, member.gid, member.uname, member.gname = name, 0, 0, "root", "root"
                # Only Chromium's own sandbox helper keeps its special right, as in the official package.
                member.mode = 0o4755 if name == f"{HOME}/chrome-sandbox" else 0o755 if member.isdir() or member.mode & 0o111 else 0o644
                out.addfile(member, source.extractfile(member) if member.isreg() else None)
        for name, link in links.items():
            add(name, tarfile.SYMTYPE, 0o777, link=link)
    return target


def obtain(release, folder, stated=None):
    deb = Path(folder) / "brave.deb"
    with deb.open("wb") as file:
        size, digest = fetch(release["file"], min(release["size"], 600 * MEBI), file)
    if (size, digest) != (release["size"], release["sha256"]):
        raise Refused("The archive does not match the signed release")
    made = package(deb, release["version"], folder, stated)
    deb.unlink()
    return made


def trim_keyring(data, dest, keys=None):
    """Keep only the pinned keys of the published keyring."""
    keys = keys or KEYS
    with tempfile.TemporaryDirectory() as home:
        gpg = ["gpg", "--homedir", home, "--batch", "--quiet"]
        subprocess.run([*gpg, "--import"], input=data, check=True, capture_output=True)
        listing = subprocess.run([*gpg, "--with-colons", "--list-keys"], check=True, capture_output=True, text=True).stdout
        found = set(re.findall(r"^pub:.*\nfpr:+([0-9A-F]{40}):", listing, re.M))
        print("Published keys:", ", ".join(sorted(found)), file=sys.stderr)
        if not found & keys:
            raise Refused("None of the published keys is known")
        subprocess.run([*gpg, "--output", str(dest), "--export", *sorted(found & keys)], check=True)


def build(folder, stated=None):
    folder = Path(folder)
    folder.mkdir(parents=True, exist_ok=True)
    keyring = folder / "brave-keyring.gpg"
    keyring.unlink(missing_ok=True)
    trim_keyring(fetch("brave-browser-archive-keyring.gpg", MEBI), keyring)
    release = latest(keyring)
    made = obtain(release, folder, stated)
    (folder / "brave.json").write_text(json.dumps(release, indent=2) + "\n")
    print(made)


def pacman(*args, **more):
    return subprocess.run(["pacman", *args], env={**os.environ, "LC_ALL": "C"}, text=True, **more)


def update():
    """Installed system only. Does nothing when Brave was removed, when offline or when Pacman is busy."""
    query = pacman("-Q", NAME, capture_output=True)
    if query.returncode:
        print("Brave is not installed. Nothing to do.")
        return
    installed = query.stdout.split()[1].rsplit("-", 1)[0]
    try:
        release = latest(KEYRING)
        if number(release["version"]) <= number(installed):
            print(f"Brave {installed} is current.")
            return
        with tempfile.TemporaryDirectory(dir="/var/tmp") as folder:
            made = obtain(release, folder)
            if missing := pacman("-T", *DEPENDS, capture_output=True).stdout.split():
                raise Refused(f"Update the system first. Missing: {' '.join(missing)}")
            if Path("/var/lib/pacman/db.lck").exists():
                print("Pacman is busy. Brave will be updated next time.")
                return
            # One application cannot break the start of the system. An empty hook folder keeps
            # Recovery's few places for system updates. Pacman's own hooks still run.
            hooks = Path(folder) / "hooks"
            hooks.mkdir()
            pacman("-U", "--noconfirm", "--noprogressbar", "--hookdir", str(hooks), str(made), check=True)
            print(f"Brave {installed} -> {release['version']}")
    except (urllib.error.URLError, TimeoutError, ConnectionError) as error:
        print(f"Brave's server cannot be reached: {error}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    make = commands.add_parser("build")
    make.add_argument("folder")
    make.add_argument("--stated", help="version written in the package, for tests")
    commands.add_parser("update")
    options = parser.parse_args()
    try:
        update() if options.command == "update" else build(options.folder, options.stated)
    except (Refused, KeyError, ValueError, tarfile.TarError, lzma.LZMAError) as error:
        sys.exit(f"Brave: refused. {error}")
