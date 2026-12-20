"""Stage the application, package list, sample and provenance for an Archiso build."""
import json
from pathlib import Path
import shutil
import struct
import sys
import tarfile

source = Path(__file__).resolve().parents[1]
app = source / "apps/toolbox"
sys.path.insert(0, str(app))
from catalog import load, resolve


def sample():
    # Ethernet ARP requests only. Locally administered MAC, RFC 5737 documentation addresses.
    mac = bytes.fromhex("020000000001")
    out = bytearray(struct.pack("<IHHIIII", 0xa1b2c3d4, 2, 4, 0, 0, 65535, 1))
    for index in range(3):
        frame = (b"\xff" * 6 + mac + struct.pack(">HHHBBH", 0x0806, 1, 0x0800, 6, 4, 1)
                 + mac + bytes([192, 0, 2, 1]) + bytes(6) + bytes([192, 0, 2, index + 2]))
        frame = frame.ljust(60, b"\0")
        out += struct.pack("<IIII", 1700000000 + index, 0, len(frame), len(frame)) + frame
    return out


def metadata(database, names):
    records = {}
    for repo in ("core", "extra"):
        with tarfile.open(database / (repo + ".db")) as db:
            for file in db:
                if not file.name.endswith("/desc"):
                    continue
                fields = {part.splitlines()[0].strip("%"): part.splitlines()[1:]
                          for part in db.extractfile(file).read().decode().strip().split("\n\n")}
                name = fields["NAME"][0]
                if name in names:
                    records[name] = dict(repo=repo, **{k: fields.get(k, []) for k in (
                        "VERSION", "FILENAME", "SHA256SUM", "CSIZE", "ISIZE", "LICENSE",
                        "ARCH", "URL", "PACKAGER", "DEPENDS", "BASE")})
    missing = names - records.keys()
    if missing:
        raise ValueError(f"Missing official packages: {sorted(missing)}")
    return records


def stage(profile, database, out):
    catalog = source / "packages/toolbox.json"
    data = load(catalog)
    base = resolve(data["base"], data["base"])
    extras = resolve(data["profiles"], data["profiles"])
    packages = profile / "packages.x86_64"
    packages.write_text("\n".join(dict.fromkeys(packages.read_text().split() + base)) + "\n")
    root = profile / "airootfs"
    dest = root / "usr/share/myasec/toolbox"
    dest.mkdir(parents=True, exist_ok=True)
    for path in [catalog, *app.glob("*.py"), app / "tools.json"]:
        shutil.copyfile(path, dest / path.name)
    shutil.copytree(app / "web", dest / "web", dirs_exist_ok=True)
    (dest / "example.pcap").write_bytes(sample())
    launchers = root / "usr/share/applications"
    launchers.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(app / "myasec-toolbox.desktop", launchers / "myasec-toolbox.desktop")
    for folder in ("etc/profile.d", "etc/xdg/plasma-workspace/env"):
        directory = root / folder
        directory.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(app / "cloud.sh", directory / "myasec-cloud.sh")
    records = metadata(database, set(base + extras))
    (out / "toolbox-packages.txt").write_text(json.dumps(records, indent=2, sort_keys=True) + "\n")
    (out / "toolbox-profiles.txt").write_text("\n".join(extras) + "\n")
    (dest / "sizes.json").write_text(json.dumps({
        name: [int(meta["CSIZE"][0]), int(meta["ISIZE"][0])] for name, meta in records.items()}))
    print(f"Toolbox: {len(base)} offline, {len(extras)} optional packages")


if __name__ == "__main__":
    stage(Path(sys.argv[1]), Path("/var/lib/pacman/sync"), Path("out"))
