#!/usr/bin/python -I
"""Privileged Btrfs operations. Never run programs from the disk under repair."""
from contextlib import contextmanager
import ctypes
from datetime import datetime, timezone
import fcntl
import json
import os
from pathlib import Path
import re
import secrets
import shutil
import stat
import subprocess
import sys
import tempfile

STORE = Path("/.snapshots")
LIVE = Path("/run/archiso")
POINT = re.compile(r"[0-9]{8}T[0-9]{6}Z-[a-f0-9]{8}-(manual|update|previous)")
UUID = re.compile(r"[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}")
RESERVE = 2 * 1024**3


class Refused(Exception):
    pass


def require(test, error="layout"):
    if not test:
        raise Refused(error)


def run(*args):
    return subprocess.check_output(args, text=True, stdin=subprocess.DEVNULL).strip()


def subvolume(path):
    info = path.lstat()
    require(stat.S_ISDIR(info.st_mode) and info.st_ino == 256 and info.st_uid == 0)
    run("btrfs", "subvolume", "show", path)


def checked_path(base, name, directory=False, error="layout"):
    # Reject symlinks in every component, including the lock-file parent.
    path = base
    for part in Path(name).parts:
        path = path / part
        require(not path.is_symlink(), error)
    require(path.is_dir() if directory else path.is_file(), error)
    return path


def marker(base, file, uuid):
    path = checked_path(base, file)
    require(path.stat().st_size <= 64 and path.read_text().strip() == uuid)


def same_kernel(boot, image):
    if boot.stat().st_size != image.stat().st_size:
        return False
    # Compare in bounded chunks without caching results across mount changes.
    with boot.open("rb") as left, image.open("rb") as right:
        while chunk := left.read(1024 * 1024):
            if chunk != right.read(len(chunk)):
                return False
        return not right.read(1)


def verify_kernel(root, name="linux"):
    # The running kernel may belong to the live ISO or predate an upgrade.
    boot = checked_path(root, "boot/vmlinuz-" + name, error="kernel")
    require(boot.stat().st_size > 0, "kernel")
    modules = checked_path(root, "usr/lib/modules", True, "kernel")
    for release in modules.iterdir():
        if release.is_symlink() or not release.is_dir():
            continue
        image, index = release / "vmlinuz", release / "modules.dep"
        if image.is_symlink() or not image.is_file():
            continue
        if index.is_symlink() or not index.is_file() or not index.stat().st_size:
            continue
        if same_kernel(boot, image):
            return
    raise Refused("kernel")


def verify_system(root, uuid):
    marker(root, "etc/myasec-layout", uuid)
    for name in ("etc/fstab", "boot/initramfs-linux.img", "boot/grub/grub.cfg"):
        require(checked_path(root, name, error="incomplete").stat().st_size > 0, "incomplete")
    for folder in ("var/lib/pacman/local", "home", ".snapshots"):
        checked_path(root, folder, True)
    verify_kernel(root)
    # Older installations and points have no fallback kernel. A partial one is refused.
    fallback = [root / "boot" / name for name in ("vmlinuz-linux-lts", "initramfs-linux-lts.img")]
    if any(os.path.lexists(path) for path in fallback):
        require(checked_path(root, "boot/initramfs-linux-lts.img", error="kernel").stat().st_size > 0, "kernel")
        verify_kernel(root, "linux-lts")


def new_point(store, kind):
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    return store / f"{stamp}-{secrets.token_hex(4)}-{kind}"


def points(store):
    return sorted((p.name for p in store.iterdir()
                   if POINT.fullmatch(p.name) and not p.is_symlink() and p.is_dir()), reverse=True)


def check_space(path):
    require(shutil.disk_usage(path).free >= RESERVE, "space")


def snapshot(kind):
    require(not LIVE.exists() and kind in ("manual", "update"))
    if kind == "manual":
        require(not Path("/var/lib/pacman/db.lck").exists(), "busy")
    uuid = run("findmnt", "-rn", "-o", "UUID", "-M", "/")
    require(UUID.fullmatch(uuid))
    for target, name in (("/", "@"), ("/home", "@home"), (STORE, "@snapshots")):
        require(run("findmnt", "-rn", "-o", "FSTYPE,UUID,FSROOT", "-M", target).split()
                == ["btrfs", uuid, "/" + name])
    marker(STORE, ".myasec-v1", uuid)
    verify_system(Path("/"), uuid)
    check_space(STORE)
    dest = new_point(STORE, kind)
    pending = STORE / ("." + dest.name)
    pending.mkdir(mode=0o700)
    try:
        run("btrfs", "subvolume", "snapshot", "-r", "/", pending / "system")
        pending.rename(dest)
        run("btrfs", "filesystem", "sync", STORE)
    except Exception:
        if pending.is_dir() and not any(pending.iterdir()):
            pending.rmdir()
        raise
    return {"created": dest.name}


def identify(devices):
    disks = [disk for disk in devices if disk["type"] == "disk"]
    require(len(disks) == 1, "disk")
    disk = disks[0]
    require(re.fullmatch(r"/dev/(?:vd[a-z]|sd[a-z]|nvme[0-9]+n[0-9]+)", disk["path"]), "disk")
    parts = disk.get("children", [])
    require(len(parts) == 2 and disk["pttype"] == "gpt", "disk")
    for dev in [disk, *parts]:
        require(not dev["ro"] and not any(dev["mountpoints"] or []), "mounted")
    require(all(p["type"] == "part" and not p.get("children") for p in parts), "disk")
    prefix = disk["path"] + ("p" if disk["path"][-1].isdigit() else "")
    require({p["path"]: p["fstype"] for p in parts} == {prefix+"1": "vfat", prefix+"2": "btrfs"}, "disk")
    uuid = next(p["uuid"] for p in parts if p["fstype"] == "btrfs")
    require(UUID.fullmatch(uuid or ""), "disk")
    return prefix+"2", uuid


def target():
    require(LIVE.exists() and Path("/sys/firmware/efi").is_dir(), "live")
    run("systemd-detect-virt", "--vm")
    devices = json.loads(run("lsblk", "--json", "--tree", "--paths", "-o",
                             "NAME,PATH,TYPE,PTTYPE,FSTYPE,UUID,MOUNTPOINTS,RO"))
    device, uuid = identify(devices["blockdevices"])
    require(run("blkid", "-p", "-s", "UUID", "-o", "value", device) == uuid, "disk")
    disk = Path(next(d["path"] for d in devices["blockdevices"] if d["type"] == "disk")).name
    diskseq = (Path("/sys/class/block") / disk / "diskseq").read_text().strip()
    return dict(device=device, uuid=uuid, serial=diskseq)


@contextmanager
def volume(device, writable):
    options = "nodev,nosuid,noexec,subvolid=5," + ("rw" if writable else "ro,rescue=nologreplay")
    # Never recursively clean a mount point, even when unmount fails.
    temp = tempfile.mkdtemp(dir="/run/myasec")
    try:
        run("mount", "-t", "btrfs", "-o", options, device["device"], temp)
        try:
            root = Path(temp)
            for name in ("@", "@home", "@snapshots"):
                subvolume(root / name)
            marker(root / "@snapshots", ".myasec-v1", device["uuid"])
            yield root
        finally:
            run("umount", temp)
    finally:
        os.rmdir(temp)


def source(top, name, uuid):
    require(isinstance(name, str) and POINT.fullmatch(name), "selection")
    folder = checked_path(top / "@snapshots", name, True)
    require(folder.stat().st_uid == os.geteuid() and not folder.stat().st_mode & 0o077)
    point = folder / "system"
    subvolume(point)
    require(run("btrfs", "property", "get", "-ts", point, "ro") == "ro=true", "incomplete")
    verify_system(point, uuid)
    return point


def exchange(a, b):
    # RENAME_EXCHANGE keeps @ present even if power is lost during activation.
    rename = ctypes.CDLL(None, use_errno=True).renameat2
    rename.argtypes = [ctypes.c_int, ctypes.c_char_p, ctypes.c_int, ctypes.c_char_p, ctypes.c_uint]
    rename.restype = ctypes.c_int
    if rename(-100, os.fsencode(a), -100, os.fsencode(b), 2) != 0:
        raise OSError(ctypes.get_errno(), "Cannot exchange root subvolumes")


def restore(top, name, uuid):
    point = source(top, name, uuid)
    check_space(top)
    store = top / "@snapshots"
    previous = new_point(store, "previous")
    pending = store / ("." + previous.name)
    pending.mkdir(mode=0o700)
    candidate = pending / "system"
    run("btrfs", "subvolume", "snapshot", point, candidate)
    verify_system(candidate, uuid)
    # Pacman held this lock while the pre-transaction snapshot was taken.
    lock = candidate / "var/lib/pacman/db.lck"
    lock.unlink(missing_ok=True)
    run("btrfs", "filesystem", "sync", top)
    exchange(top / "@", candidate)
    try:
        run("btrfs", "property", "set", "-ts", candidate, "ro", "true")
        pending.rename(previous)
        run("btrfs", "filesystem", "sync", top)
    except Exception as error:
        raise Refused("activated") from error
    return {"restored": name, "previous": previous.name}


def live_request(request):
    require(isinstance(request, dict) and request.get("action") in ("list", "restore"), "selection")
    device = target()
    with volume(device, False) as top:
        if request["action"] == "list":
            return {**device, "points": points(top / "@snapshots"), "free": shutil.disk_usage(top).free}
        require(request.get("confirm") is True and request.get("target") == device, "selection")
        source(top, request.get("point"), device["uuid"])
    require(target() == device, "changed")
    with volume(device, True) as top:
        return restore(top, request["point"], device["uuid"])


def main():
    os.environ.clear()
    os.environ.update(PATH="/usr/bin", LC_ALL="C", HOME="/root")
    os.chdir("/")
    os.umask(0o077)
    require(os.geteuid() == 0 and len(sys.argv) == 2, "authorization")
    mode = sys.argv[1]
    request = json.loads(sys.stdin.buffer.readline(2049)) if mode == "live" else None
    state = Path("/run/myasec")
    state.mkdir(mode=0o700, exist_ok=True)
    with (state / "lock").open("a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError as error:
            raise Refused("busy") from error
        return live_request(request) if mode == "live" else snapshot(mode)


def update_error(reason):
    actions = {
        "kernel": ("Check vmlinuz-linux and the linux-lts files in /boot, and the matching vmlinuz and modules.dep in /usr/lib/modules.",
                   "Vérifiez vmlinuz-linux et les fichiers linux-lts dans /boot, ainsi que les fichiers vmlinuz et modules.dep correspondants dans /usr/lib/modules."),
        "space": ("Make at least 2 GiB available on the system volume, then retry.",
                  "Libérez de l’espace sur le volume système pour disposer de 2 Gio, puis réessayez."),
        "busy": ("Wait for Recovery to finish, then retry.",
                 "Attendez la fin de la restauration ou de la sauvegarde, puis réessayez."),
        "incomplete": ("Check the boot files and /etc/fstab.",
                       "Vérifiez les fichiers de démarrage et /etc/fstab."),
        "layout": ("Check the Btrfs mounts for /, /home and /.snapshots.",
                   "Vérifiez les montages Btrfs de /, /home et /.snapshots."),
    }
    en, fr = actions.get(reason, ("Check the disk in Myasec Recovery before retrying.",
                                  "Vérifiez le disque dans Myasec Recovery avant de réessayer."))
    return (f"Myasec Recovery: Package changes blocked. {en}\n"
            f"Myasec Recovery : modification des paquets bloquée. {fr}")


if __name__ == "__main__":
    try:
        print(json.dumps(main()))
    except (Refused, OSError, ValueError, subprocess.SubprocessError) as error:
        reason = str(error) if isinstance(error, Refused) else "failed"
        if sys.argv[1:] == ["update"]:
            print(update_error(reason), file=sys.stderr)
        else:
            print(json.dumps({"error": reason}))
            print("Myasec Recovery:", type(error).__name__, error, file=sys.stderr)
        sys.exit(1)
