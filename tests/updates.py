"""A08 extension. Only the installed throwaway QEMU disk, after rollback."""
import base64
import gzip
import re

from boot import out
from recovery import login


# Test an actual same-package upgrade, independent of the earlier LTS boot.
# Keep the VM offline and fail if either sync database wants an unstaged update.
TRANSACTION = r"""
export LC_ALL=C
test "$(systemd-detect-virt --vm)" != none
test "$(findmnt -rn -o SOURCE -M / | cut -d '[' -f1)" = /dev/vda2
test "$(findmnt -rn -o FSROOT -M /)" = /@
test "$(findmnt -rn -o FSROOT -M /home)" = /@home
test "$(findmnt -rn -o FSROOT -M /.snapshots)" = /@snapshots
test -e /etc/pacman.d/hooks/00-myasec.hook
test -f /home/tester/a08-personal
test "$(blockdev --getro /dev/disk/by-label/MYASEC_A08)" = 1

work=$(mktemp -d)
media=$work/cd
mkdir "$media"
mount -t iso9660 -o ro,nosuid,nodev,noexec /dev/disk/by-label/MYASEC_A08 "$media"
reserve=$(mktemp /home/.update-reserve.XXXXXXXX)
cleanup() {
    rm -f -- "$reserve"
    cd /
    umount "$media"
}
trap cleanup EXIT
cd "$media/updates"
sha256sum -c SHA256SUMS
(cd baseline && sha256sum -c SHA256SUMS)
packages=(baseline/linux-*.pkg.tar.zst)
test "${#packages[@]}" = 1
old=${packages[0]}
pacman-key --verify "$old.sig" "$old"
cat > "$work/pacman.conf" <<CONF
[options]
Architecture = auto
SigLevel = Required DatabaseOptional
LocalFileSigLevel = Required
CheckSpace
[core]
Server = file://$PWD
[extra]
Server = file://$PWD
CONF
pm=(pacman --config "$work/pacman.conf" --noconfirm)
version() { pacman -Q linux | cut -d' ' -f2; }
points() { find /.snapshots -mindepth 1 -maxdepth 1 -name '*-update' -type d | sort; }
free_bytes() { python -c 'import shutil; print(shutil.disk_usage("/.snapshots").free)'; }
test ! -e /var/lib/pacman/db.lck
if pacman -Q tree; then exit 1; fi
"${pm[@]}" -U "$old"
before=$(version)
test "$before" = 7.3.8.arch1-1
test -s /boot/initramfs-linux.img
sha256sum /boot/vmlinuz-linux /boot/initramfs-linux.img > "$work/before"
points > "$work/points"
pacman -Q > "$work/installed"
echo "PACMAN_OLD=$before"

# Reserve Btrfs extents without writing a disk's worth of bytes to the host.
# Leave headroom for the OS and Pacman's own space check.
free=$(free_bytes)
test "$free" -gt $((4*1024**3))
fallocate -l "$((free - 1536*1024**2))" "$reserve"
sync
low=$(free_bytes)
test "$low" -ge $((512*1024**2))
test "$low" -lt $((2*1024**3))
if "${pm[@]}" -Syu > "$work/rejected" 2>&1; then
    echo "Expected the Myasec hook to block the upgrade"
    exit 1
fi
tail -15 "$work/rejected"
grep -Fq 'Make at least 2 GiB available' "$work/rejected"
grep -Fq 'disposer de 2 Gio' "$work/rejected"
test ! -e /var/lib/pacman/db.lck
pacman -Q | cmp "$work/installed" -
points | cmp "$work/points" -
sha256sum -c "$work/before"
echo "PACMAN_BLOCKED=$low"

rm -f -- "$reserve"
sync
test "$(free_bytes)" -gt $((2*1024**3))
"${pm[@]}" -Syu
after=$(version)
test "$(vercmp "$after" "$before")" = 1
test ! -e /var/lib/pacman/db.lck
# A full system upgrade must leave no package below its synced version.
"${pm[@]}" -Qu > "$work/pending" || test "$?" = 1
test ! -s "$work/pending"
points > "$work/after"
mapfile -t added < <(comm -13 "$work/points" "$work/after")
test "${#added[@]}" = 1
point=${added[0]}/system
test "$(btrfs property get -ts "$point" ro)" = ro=true
test -d "$point/var/lib/pacman/local/linux-$before"
cmp "$point/boot/vmlinuz-linux" "$point/usr/lib/modules/7.3.8-arch1-1/vmlinuz"
echo "PACMAN_UPGRADED=$after"

# Remove only a utility introduced by this test. Removal also needs a snapshot.
"${pm[@]}" -S tree
test -x /usr/bin/tree
points > "$work/before-remove"
"${pm[@]}" -R tree
test ! -e /usr/bin/tree
test ! -e /var/lib/pacman/db.lck
points > "$work/removed"
mapfile -t removed < <(comm -13 "$work/before-remove" "$work/removed")
test "${#removed[@]}" = 1
test -x "${removed[0]}/system/usr/bin/tree"
test "$(btrfs property get -ts "${removed[0]}/system" ro)" = ro=true
echo PACMAN_REMOVED
sync
"""

REBOOT = r"""
test "$(findmnt -rn -o FSROOT -M /)" = /@
test "$(cat /home/tester/a08-personal)" = keep-after-restore
test "$(stat -c %U /home/tester/a08-personal)" = tester
test ! -e /var/lib/pacman/db.lck
test -s /boot/initramfs-linux.img
release=$(uname -r)
test -s "/usr/lib/modules/$release/modules.dep"
cmp /boot/vmlinuz-linux "/usr/lib/modules/$release/vmlinuz"
test "$(pacman -Qqo "/usr/lib/modules/$release/vmlinuz")" = linux
test -s /boot/initramfs-linux-lts.img
cmp /boot/vmlinuz-linux-lts /usr/lib/modules/*-lts/vmlinuz
echo "PACMAN_BOOT=$release"
echo "PACMAN_VERSION=$(pacman -Q linux | cut -d' ' -f2)"
"""


def run_guest(send, wait, body, marker):
    payload = "set -euo pipefail\ntrap 'echo \"A08_FAIL line=$LINENO\"' ERR\n" + body
    encoded = base64.b64encode(gzip.compress(payload.encode()))
    if len(encoded) > 3500:
        raise ValueError("Update check exceeds the serial line limit")
    send(b"echo " + encoded + b" | base64 -d | gzip -d | sudo -n bash -e && "
         b"printf 'A08:%s\\n' " + marker + b" || printf 'A08_%s\\n' FAIL\n")
    return wait(b"A08:" + marker, 480)


def value(output, label):
    matches = re.findall(rb"PACMAN_" + label + rb"=([A-Za-z0-9._+:-]{1,128})\r*\n", output)
    if len(matches) != 1:
        raise RuntimeError(f"Missing or ambiguous update evidence: {label.decode()}")
    return matches[0].decode("ascii")


def report(before, boot):
    old = value(before, b"OLD")
    new = value(before, b"UPGRADED")
    size = int(value(before, b"BLOCKED"))
    release = value(boot, b"BOOT")
    if (new == old or value(boot, b"VERSION") != new or b"PACMAN_REMOVED" not in before
            or not 512 * 1024**2 <= size < 2 * 1024**3):
        raise RuntimeError("Incomplete package transaction or inconsistent disk-only reboot")
    return (f"Pacman refused the transaction at {size} bytes free. No package or boot file changed.\n"
            f"Full signed offline pacman -Syu: linux {old} -> {new}. Disk-only boot: {release}.\n"
            "Read-only points verified before upgrade and removal. Personal file retained.\n")


def exercise(guest, tmp, password):
    with guest(tmp, False, kernel_cd=True) as (send, wait, keys, _):
        login(send, wait, keys, password)
        transaction = run_guest(send, wait, TRANSACTION, b"pacman-upgraded")
        send(b"sudo -n systemctl poweroff\n")
    with guest(tmp, False) as (send, wait, keys, _):
        login(send, wait, keys, password)
        boot = run_guest(send, wait, REBOOT, b"pacman-rebooted")
        send(b"sudo -n systemctl poweroff\n")
    evidence = report(transaction, boot)
    (out / "updates.txt").write_text(evidence)
    print(evidence, flush=True)
