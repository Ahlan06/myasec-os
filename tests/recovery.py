"""A08. Only run inside tests/install.py's disposable offline QEMU guest."""
import base64
import gzip
from pathlib import Path
import re
import time

from boot import capture, out

KERNEL_CD = Path("build/a08/kernel.iso")
# The outer VM failure handler must also suppress screenshots after a failed keypress.
AUTH_IN_PROGRESS = False

# The native layout must already exist. Never build a substitute during the test.
# /home survives root rollback and keeps independent evidence across disk boots.
BASE = r"""
test "$(systemd-detect-virt --vm)" != none
test "$(findmnt -rn -o SOURCE -M / | cut -d '[' -f1)" = /dev/vda2
test "$(findmnt -rn -o FSROOT -M /)" = /@
test "$(findmnt -rn -o FSROOT -M /home)" = /@home
test "$(findmnt -rn -o FSROOT -M /.snapshots)" = /@snapshots
test -e /etc/pacman.d/hooks/00-myasec.hook
test ! -e /etc/sudoers.d/10-myasec-live
proof=/home/.a08-proof
kernel=$(uname -r)
test -s "/usr/lib/modules/$kernel/modules.dep"
cmp "/usr/lib/modules/$kernel/vmlinuz" /boot/vmlinuz-linux
printf 'A08_KERNEL=%s\n' "$kernel"
"""

UPDATE = BASE + r"""
test "$(cat "/usr/lib/modules/$kernel/pkgbase")" = linux
test ! -e /boot/vmlinuz-linux-lts
mkdir -m 700 "$proof"
echo "$kernel" > "$proof/original"
pacman -Q linux > "$proof/package"
cd /
sha256sum boot/vmlinuz-linux boot/initramfs-linux.img boot/grub/grub.cfg \
    "usr/lib/modules/$kernel/modules.dep" > "$proof/original.sha256"

media=$(mktemp -d)
mount -t iso9660 -o ro,nosuid,nodev,noexec /dev/disk/by-label/MYASEC_A08 "$media"
cd "$media"
sha256sum -c SHA256SUMS
packages=(linux-lts-*-x86_64.pkg.tar.zst)
test "${#packages[@]}" = 1
lts=${packages[0]}
pacman-key --verify "$lts.sig" "$lts"
test "$(pacman -Qp "$lts" | cut -d' ' -f1)" = linux-lts

sleep 2
cd "$(mktemp -d)"
mkdir -p usr/share/myasec
for version in 1 2; do
    echo "$version" > usr/share/myasec/a08-version
    printf 'pkgname = myasec-a08\npkgver = %s-1\npkgdesc = A08 offline fixture\narch = any\nsize = 2\n' "$version" > .PKGINFO
    bsdtar -cf "myasec-a08-$version-1-any.pkg.tar" .PKGINFO usr/
done
pacman --noconfirm -U ./myasec-a08-1-1-any.pkg.tar
# Upgrading v1 triggers the real pre-transaction hook before either package changes.
pacman --noconfirm -U ./myasec-a08-2-1-any.pkg.tar "$media/$lts"
umount "$media"
test "$(cat /usr/share/myasec/a08-version)" = 2
test "$(pacman -Q myasec-a08)" = 'myasec-a08 2-1'
points=(/.snapshots/*-update/system)
test "${#points[@]}" = 1
test "$(btrfs property get -ts "${points[0]}" ro)" = ro=true
test "$(cat "${points[0]}/usr/share/myasec/a08-version")" = 1
test ! -e "${points[0]}/boot/vmlinuz-linux-lts"
(cd "${points[0]}" && sha256sum -c "$proof/original.sha256")
sudo -u tester sh -c 'echo keep-after-restore > /home/tester/a08-personal'
test ! -e "${points[0]}/home/tester/a08-personal"

# Exercise replacement of the actual boot files, without rewriting GRUB or EFI.
# Only this temporary guest boots the LTS pair under the original filenames.
cd /
test -s boot/vmlinuz-linux-lts
test -s boot/initramfs-linux-lts.img
cp boot/vmlinuz-linux-lts boot/vmlinuz-linux
cp boot/initramfs-linux-lts.img boot/initramfs-linux.img
sha256sum boot/vmlinuz-linux boot/initramfs-linux.img > "$proof/lts.sha256"
sync
"""

BOOT_LTS = BASE + r"""
test "$kernel" != "$(cat "$proof/original")"
test "$(cat "/usr/lib/modules/$kernel/pkgbase")" = linux-lts
test "$(pacman -Qqo "/usr/lib/modules/$kernel/vmlinuz")" = linux-lts
test "$(pacman -Q myasec-a08)" = 'myasec-a08 2-1'
cd /
sha256sum -c "$proof/lts.sha256"
echo "$kernel" > "$proof/lts"
sync
"""

VERIFY = BASE + r"""
test "$kernel" = "$(cat "$proof/original")"
test "$(pacman -Q linux)" = "$(cat "$proof/package")"
test "$(pacman -Qqo "/usr/lib/modules/$kernel/vmlinuz")" = linux
test ! -e "/usr/lib/modules/$(cat "$proof/lts")"
test ! -e /boot/vmlinuz-linux-lts
test ! -e /boot/initramfs-linux-lts.img
if pacman -Q linux-lts; then exit 1; fi
cd /
sha256sum -c "$proof/original.sha256"
test "$(cat /usr/share/myasec/a08-version)" = 1
test "$(pacman -Q myasec-a08)" = 'myasec-a08 1-1'
test ! -e /var/lib/pacman/db.lck
test "$(cat /home/tester/a08-personal)" = keep-after-restore
test "$(stat -c %U /home/tester/a08-personal)" = tester
previous=(/.snapshots/*-previous/system)
test "${#previous[@]}" = 1
test "$(cat "${previous[0]}/usr/share/myasec/a08-version")" = 2
test "$(btrfs property get -ts "${previous[0]}" ro)" = ro=true
test "$(cat /.snapshots/*-update/system/usr/share/myasec/a08-version)" = 1
cd "${previous[0]}"
sha256sum -c "$proof/lts.sha256"
test -s "usr/lib/modules/$(cat "$proof/lts")/modules.dep"
"""


def kernel_release(output):
    # Only export the release, never the serial login stream.
    releases = re.findall(rb"A08_KERNEL=([a-zA-Z0-9._+-]{1,128})\r*\n", output)
    if len(releases) != 1:
        raise RuntimeError("Missing or ambiguous A08 kernel release")
    return releases[0].decode("ascii")


def script(send, wait, text, label):
    body = 'set -euo pipefail\ntrap \'echo "A08_FAIL line=$LINENO"\' ERR\n' + text
    encoded = base64.b64encode(gzip.compress(body.encode())).decode()
    if len(encoded) >= 3500:
        raise ValueError("A08 script too large for the guest serial console")
    send(("echo " + encoded + " | base64 -d | gzip -d | sudo -n bash -e && "
          + "printf 'A08:%s\\n' " + label + " || printf 'A08_%s\\n' FAIL\n").encode())
    output = wait(("A08:" + label).encode(), 300 if label == "updated" else 110)
    release = kernel_release(output)
    print(f"A08 {label} kernel: {release}", flush=True)
    return release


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


def event(send, wait, word, count=2):
    expected = f"loaded {count}" if word == "loaded" else word
    command = ("for i in {1..45}; do grep -q 'Recovery " + expected +
               "' /tmp/recovery-test.log 2>/dev/null && break; "
               "grep -q 'Recovery error' /tmp/recovery-test.log 2>/dev/null && break; "
               "sleep 1; done; grep -q 'Recovery " + expected +
               "' /tmp/recovery-test.log && printf 'A08:%s\\n' " + word +
               " || { tail -15 /tmp/recovery-test.log; printf 'A08_%s\\n' FAIL; }\n")
    send(command.encode())
    wait(("A08:" + word).encode(), 55)
    time.sleep(2)


def open_recovery(send, wait, count=2):
    send(b"systemd-run --user --unit=a08-recovery /usr/bin/bash -c 'exec python -u /usr/share/myasec/recovery/main.py --fr > /tmp/recovery-test.log 2>&1' || printf 'A08_%s\\n' FAIL\n")
    event(send, wait, "loaded", count)


# Observe the compositor's active *process*, not a translated title or pixels.
# The transient script only reports a PID. It never simulates or redirects input.
FOCUS = r"""
set -euo pipefail
trap 'echo "KDE authorization check failed at line $LINENO"' ERR
app=$(systemctl --user show -p MainPID --value a08-recovery.service)
[[ $app =~ ^[1-9][0-9]*$ ]]
probe=$(mktemp --suffix=.js)
name="A08Focus${RANDOM}${RANDOM}"
scripting() { busctl --user call org.kde.KWin /Scripting org.kde.kwin.Scripting "$@"; }
trap 'scripting unloadScript s "$name" >/dev/null || true; rm -f "$probe"' EXIT
for i in {1..30}; do
    if pgrep -x -P "$app" pkexec >/dev/null; then break; fi
    sleep 1
done
pgrep -x -P "$app" pkexec >/dev/null
sleep 2
echo "console.warn('$name=' + (workspace.activeWindow ? workspace.activeWindow.pid : 0));" > "$probe"
id=$(scripting loadScript ss "$probe" "$name")
[[ $id =~ ^i\ [0-9]+$ ]]
busctl --user call org.kde.KWin "/Scripting/Script${id#i }" org.kde.kwin.Script run
for i in {1..20}; do
    pid=$(sudo -n journalctl -b -n 250 --no-pager -o cat | sed -n "s/.*$name=\([0-9]*\)$/\1/p")
    if [[ $pid =~ ^[1-9][0-9]*$ ]]; then break; fi
    sleep .1
done
[[ $pid =~ ^[1-9][0-9]*$ ]]
exe=$(sudo -n readlink "/proc/$pid/exe")
test "${exe##*/}" = polkit-kde-authentication-agent-1
pgrep -x -P "$app" pkexec >/dev/null
"""

EMPTY = r"""
set -euo pipefail
test "$(findmnt -rn -o FSROOT -M /.snapshots)" = /@snapshots
shopt -s nullglob
points=(/.snapshots/*)
test "${#points[@]}" = 0
"""

MANUAL = r"""
set -euo pipefail
shopt -s nullglob
points=(/.snapshots/*)
test "${#points[@]}" = 1
[[ ${points[0]} = *-manual ]]
test "$(sudo -n btrfs property get -ts "${points[0]}/system" ro)" = ro=true
"""


def check_session(send, wait, body, marker):
    # Stay in the desktop user's D-Bus session. Never send a password over this channel.
    encoded = base64.b64encode(gzip.compress(body.encode())).decode()
    send(("echo " + encoded + " | base64 -d | gzip -d | bash -e && "
          + "printf 'A08:%s\\n' " + marker + " || printf 'A08_%s\\n' FAIL\n").encode())
    wait(("A08:" + marker).encode(), 50)


def manual_point(send, wait, keys, password, qmp):
    global AUTH_IN_PROGRESS
    check_session(send, wait, EMPTY, "empty")
    open_recovery(send, wait, count=0)
    keys("ctrl-n")
    check_session(send, wait, FOCUS, "cancel-dialog")
    capture(qmp, "recovery-authorization")
    keys("esc")
    event(send, wait, "cancelled")
    check_session(send, wait, EMPTY, "empty-after-cancel")
    keys("ctrl-n")
    check_session(send, wait, FOCUS, "password-dialog")
    AUTH_IN_PROGRESS = True
    # guest.keys already maps QEMU scancodes for Welcome's French keyboard.
    keys(*password, "ret")
    event(send, wait, "loaded", count=1)
    check_session(send, wait, MANUAL, "manual-readonly")
    AUTH_IN_PROGRESS = False
    capture(qmp, "recovery-manual")


def screen_sample(qmp, name):
    capture(qmp, name)
    image = out / f"desktop-{name}.ppm"
    _, geometry, _, pixels = image.read_bytes().split(b"\n", 3)
    w, h = map(int, geometry.split())
    return bytes(pixels[3*(y*w+x)+1] for y in range(h//3, 2*h//3, 5)
                 for x in range(w//4, 3*w//4, 5))


def exercise(guest, tmp, password):
    with guest(tmp, False, kernel_cd=True) as (send, wait, keys, qmp):
        login(send, wait, keys, password)
        manual_point(send, wait, keys, password, qmp)
        original = script(send, wait, UPDATE, "updated")
        send(b"sudo -n systemctl poweroff\n")
    with guest(tmp, False) as (send, wait, keys, qmp):
        login(send, wait, keys, password)
        lts = script(send, wait, BOOT_LTS, "booted-lts")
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
        restored = script(send, wait, VERIFY, "restored")
        capture(qmp, "recovery-desktop")
        send(b"sudo -n systemctl poweroff\n")
    if original == lts or original != restored:
        raise RuntimeError("The kernel did not change and return to the original release")
    (out / "recovery.txt").write_text(
        "A08 QEMU passed on a new Calamares installation with native Btrfs subvolumes.\n"
        f"Running kernels (uname -r): {original} -> {lts} -> {restored}.\n"
        "Signed linux-lts on a test CD, boot files replaced only in the disposable VM.\n"
        "KDE polkit cancelled (zero points), then authorized (one read-only manual point).\n"
        "Automatic point before offline local package 1 -> 2 -> 1.\n"
        "Restored from live ISO. Disk-only boots, Plasma, boot checksums, modules, Pacman database, "
        "new personal file and preserved previous root verified.\n")
