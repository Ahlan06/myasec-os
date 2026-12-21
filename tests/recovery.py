"""A08. Only run inside tests/install.py's disposable offline QEMU guest."""
import base64
import gzip
import time

from boot import capture, out

# Until the installer has a named-subvolume layout, construct the contract ONLY
# in the throwaway guest, after the unchanged Calamares / Welcome test. No host
# disk, user-facing migration, or code from this fixture goes into the image.
LAYOUT = r"""
test "$(systemd-detect-virt --vm)" != none
test "$(findmnt -rn -o FSTYPE -M /)" = btrfs
test "$(findmnt -rn -o SOURCE -M / | cut -d '[' -f1)" = /dev/vda2
test "$(id -u tester)" -ge 1000
test -e /usr/lib/myasec-recovery
if test "$(findmnt -rn -o FSROOT -M /)" = /@; then
    test "$(findmnt -rn -o FSROOT -M /home)" = /@home
    test "$(findmnt -rn -o FSROOT -M /.snapshots)" = /@snapshots
    echo native > /home/tester/.a08-layout
else
    test "$(findmnt -rn -o FSROOT -M /)" = /
    test ! -e /@ && test ! -e /@home && test ! -e /@snapshots || exit 1
    uuid=$(findmnt -rn -o UUID -M /)
    efi=$(findmnt -rn -o UUID -M /boot/efi)
    test -n "$uuid"
    test -n "$efi"
    btrfs subvolume snapshot / /@
    btrfs subvolume create /@home
    btrfs subvolume create /@snapshots
    # Move only the copy inside the new test snapshot. The source /home stays intact.
    mv /@/home/tester /@home/tester
    test ! -e /@/home/tester
    echo fixture > /@home/tester/.a08-layout
    mkdir -p /@/.snapshots /@/etc/pacman.d/hooks
    echo "$uuid" > /@/etc/myasec-layout
    echo "$uuid" > /@snapshots/.myasec-v1
    install -m644 /usr/share/myasec/recovery/00-myasec.hook /@/etc/pacman.d/hooks/
    cat > /@/etc/fstab <<FSTAB
UUID=$uuid / btrfs rw,compress=zstd,subvol=@ 0 0
UUID=$uuid /home btrfs rw,compress=zstd,subvol=@home 0 0
UUID=$uuid /.snapshots btrfs rw,compress=zstd,subvol=@snapshots 0 0
UUID=$efi /boot/efi vfat umask=0077 0 2
FSTAB
    # The existing VM-only GRUB binary loads this file from the top level.
    cat > /boot/grub/grub.cfg <<GRUB
set timeout=1
menuentry 'Myasec OS - A08 disposable fixture' {
    search --no-floppy --fs-uuid --set=root $uuid
    linux /@/boot/vmlinuz-linux root=UUID=$uuid rootflags=subvol=@ rw console=tty0 console=ttyS0,115200n8
    initrd /@/boot/initramfs-linux.img
}
GRUB
fi
sync
"""

# Local test package, no scripts, external repositories or changes to signature policy.
UPDATE = r"""
test "$(findmnt -rn -o FSROOT -M /)" = /@
test "$(findmnt -rn -o FSROOT -M /home)" = /@home
test "$(findmnt -rn -o FSROOT -M /.snapshots)" = /@snapshots
test -e /etc/pacman.d/hooks/00-myasec.hook
test ! -e /etc/sudoers.d/10-myasec-live
/usr/lib/myasec-recovery manual
manual=(/.snapshots/*-manual/system)
test "${#manual[@]}" = 1
test "$(btrfs property get -ts "${manual[0]}" ro)" = ro=true
sleep 2
cd "$(mktemp -d)"
mkdir -p usr/share/myasec
for version in 1 2; do
    echo "$version" > usr/share/myasec/a08-version
    printf 'pkgname = myasec-a08\npkgver = %s-1\npkgdesc = A08 offline fixture\narch = any\nsize = 2\n' "$version" > .PKGINFO
    bsdtar -cf "/tmp/myasec-a08-$version-1-any.pkg.tar" .PKGINFO usr/
    pacman --noconfirm -U "/tmp/myasec-a08-$version-1-any.pkg.tar"
done
test "$(cat /usr/share/myasec/a08-version)" = 2
test "$(pacman -Q myasec-a08)" = 'myasec-a08 2-1'
points=(/.snapshots/*-update/system)
test "${#points[@]}" = 1
test "$(btrfs property get -ts "${points[0]}" ro)" = ro=true
test "$(cat "${points[0]}/usr/share/myasec/a08-version")" = 1
sudo -u tester sh -c 'echo keep-after-restore > /home/tester/a08-personal'
test ! -e "${points[0]}/home/tester/a08-personal"
sha256sum /boot/vmlinuz-linux /boot/initramfs-linux.img > /home/tester/a08-boot.sha256
test -d /usr/lib/modules/"$(uname -r)"
sync
"""

VERIFY = r"""
test "$(findmnt -rn -o FSROOT -M /)" = /@
test "$(findmnt -rn -o FSROOT -M /home)" = /@home
test "$(cat /usr/share/myasec/a08-version)" = 1
test "$(pacman -Q myasec-a08)" = 'myasec-a08 1-1'
test ! -e /var/lib/pacman/db.lck
test "$(cat /home/tester/a08-personal)" = keep-after-restore
test "$(stat -c %U /home/tester/a08-personal)" = tester
test -s /usr/lib/modules/"$(uname -r)"/modules.dep
sha256sum -c /home/tester/a08-boot.sha256
previous=(/.snapshots/*-previous/system)
test "$(cat "${previous[0]}/usr/share/myasec/a08-version")" = 2
test "$(btrfs property get -ts "${previous[0]}" ro)" = ro=true
test "$(cat /.snapshots/*-update/system/usr/share/myasec/a08-version)" = 1
"""


def script(send, wait, text, label):
    body = 'set -euo pipefail\ntrap \'echo "A08_FAIL line=$LINENO"\' ERR\n' + text
    encoded = base64.b64encode(gzip.compress(body.encode())).decode()
    assert len(encoded) < 3500
    send(("echo " + encoded + " | base64 -d | gzip -d | sudo -n bash -e && "
          + "printf 'A08:%s\\n' " + label + " || printf 'A08_%s\\n' FAIL\n").encode())
    wait(("A08:" + label).encode(), 110)


def login(send, wait, keys, password):
    wait(b"login:", 300)
    send(b"tester\n")
    wait(b"Password:", 20)
    send(password.encode() + b"\n")
    wait(b"tester@myasec", 30)
    time.sleep(8)
    keys(*password, "ret")
    send(b"sudo -k; sudo -p 'Admin %u: ' -v && echo A08:$(id -un):sudo\n")
    wait(b"Admin tester: ", 90)
    send(password.encode() + b"\n")
    wait(b"A08:tester:sudo", 90)
    plasma(send, wait)


def plasma(send, wait):
    send(b"until busctl --user status org.kde.plasmashell >/dev/null 2>&1; do sleep 2; done; printf 'A08:%s\\n' plasma\n")
    wait(b"A08:plasma", 150)
    time.sleep(6)


def event(send, wait, word):
    expected = "loaded 2" if word == "loaded" else word
    command = ("for i in {1..45}; do grep -q 'Recovery " + expected +
               "' /tmp/recovery-test.log 2>/dev/null && break; "
               "grep -q 'Recovery error' /tmp/recovery-test.log 2>/dev/null && break; "
               "sleep 1; done; grep -q 'Recovery " + expected +
               "' /tmp/recovery-test.log && printf 'A08:%s\\n' " + word +
               " || { tail -15 /tmp/recovery-test.log; printf 'A08_%s\\n' FAIL; }\n")
    send(command.encode())
    wait(("A08:" + word).encode(), 55)
    time.sleep(2)


def open_recovery(send, wait):
    send(b"systemd-run --user /usr/bin/bash -c 'exec python -u /usr/share/myasec/recovery/main.py --fr > /tmp/recovery-test.log 2>&1' || printf 'A08_%s\\n' FAIL\n")
    event(send, wait, "loaded")


def screen_sample(qmp, name):
    capture(qmp, name)
    image = out / f"desktop-{name}.ppm"
    _, geometry, _, pixels = image.read_bytes().split(b"\n", 3)
    w, h = map(int, geometry.split())
    return bytes(pixels[3*(y*w+x)+1] for y in range(h//3, 2*h//3, 5)
                 for x in range(w//4, 3*w//4, 5))


def exercise(guest, tmp, password):
    with guest(tmp, False) as (send, wait, keys, qmp):
        login(send, wait, keys, password)
        script(send, wait, UPDATE, "updated")
        before = screen_sample(qmp, "recovery-before")
        open_recovery(send, wait)
        for _ in range(10):
            after = screen_sample(qmp, "recovery-installed")
            if sum(abs(a - b) > 16 for a, b in zip(before, after)) > len(before) * .20:
                break
            time.sleep(1)
        else:
            raise RuntimeError("The installed Recovery window never appeared")
        send(b"sudo -n systemctl poweroff\n")
    with guest(tmp, True) as (send, wait, keys, qmp):
        wait(b"0.6 Alpha | Live console", 450)
        plasma(send, wait)
        # Exercise the fixed sudo path independently from the Qt process.
        send(b"""echo '{"action":"list"}' | sudo -n /usr/lib/myasec-recovery live && printf 'A08:%s\\n' scanned || printf 'A08_%s\\n' FAIL\n""")
        wait(b"A08:scanned", 30)
        open_recovery(send, wait)
        capture(qmp, "recovery-live")
        keys("ret")
        time.sleep(2)
        capture(qmp, "recovery-confirm")
        # Initial focus is Cancel. Exercise it, reopen, then explicitly confirm.
        keys("ret")
        time.sleep(1)
        keys("ret")
        time.sleep(1)
        keys("tab", "ret")
        event(send, wait, "activated")
        capture(qmp, "recovery-restored")
        send(b"systemctl --no-ask-password poweroff || busctl --user call org.kde.Shutdown /Shutdown org.kde.Shutdown logoutAndShutdown\n")
    with guest(tmp, False) as (send, wait, keys, qmp):
        login(send, wait, keys, password)
        script(send, wait, VERIFY, "restored")
        capture(qmp, "recovery-desktop")
        send(b"sudo -n systemctl poweroff\n")
    (out / "recovery.txt").write_text(
        "A08 QEMU passed on a disposable Btrfs test layout. Manual and automatic points. Offline local package 1 -> 2 -> 1.\n"
        "Restored from the live ISO. Disk-only reboot, Plasma, boot checksums, modules, Pacman database, "
        "new personal file and preserved previous root verified. No kernel version upgrade tested.\n")
