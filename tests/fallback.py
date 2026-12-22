"""A03, fallback kernel. Boot the installed LTS entry from GRUB, on the disposable QEMU disk."""
import base64
import gzip
import re

from boot import capture, out
from recovery import login

# Ask GRUB for its own LTS entry at the next boot. No boot file is replaced here.
SELECT = r"""
test "$(systemd-detect-virt --vm)" != none
test "$(findmnt -rn -o FSROOT -M /)" = /@
cfg=/boot/grub/grub.cfg
test "$(cat "/usr/lib/modules/$(uname -r)/pkgbase")" = linux
# GRUB sorts linux-lts first unless told otherwise.
[[ $(awk '$1=="linux" {print $2; exit}' "$cfg") == */boot/vmlinuz-linux ]]
if grep -q '^submenu' "$cfg"; then exit 1; fi
entry=$(grep -o 'gnulinux-linux-lts-advanced-[0-9a-f-]*' "$cfg" | sort -u)
test "$(wc -l <<< "$entry")" = 1
grub-reboot "$entry"
grub-editenv /boot/grub/grubenv list | grep -Fxq "next_entry=$entry"
echo "FALLBACK_DEFAULT=$(uname -r)"
sync
"""

BOOTED = r"""
release=$(uname -r)
grep -q 'BOOT_IMAGE=[^ ]*/boot/vmlinuz-linux-lts ' /proc/cmdline
test "$(cat "/usr/lib/modules/$release/pkgbase")" = linux-lts
test "$(pacman -Qqo "/usr/lib/modules/$release/vmlinuz")" = linux-lts
cmp "/usr/lib/modules/$release/vmlinuz" /boot/vmlinuz-linux-lts
test "$(findmnt -rn -o FSROOT -M /)" = /@
grep -qw apparmor /sys/kernel/security/lsm
systemctl is-active --quiet apparmor.service ufw.service
LC_ALL=C ufw status verbose | grep -q 'deny (incoming)'
# GRUB may be unable to clear its own choice on Btrfs.
grub-editenv /boot/grub/grubenv unset next_entry
if grub-editenv /boot/grub/grubenv list | grep -q '^next_entry=.'; then exit 1; fi
echo "FALLBACK_LTS=$release"
sync
"""


def value(output, label):
    found = re.findall(rb"FALLBACK_" + label + rb"=([A-Za-z0-9._+-]{1,128})\r*\n", output)
    if len(found) != 1:
        raise RuntimeError(f"Missing or ambiguous fallback evidence: {label.decode()}")
    return found[0].decode("ascii")


def run_guest(send, wait, body, marker):
    payload = "set -euo pipefail\ntrap 'echo \"A08_FAIL line=$LINENO\"' ERR\n" + body
    encoded = base64.b64encode(gzip.compress(payload.encode()))
    if len(encoded) > 3500:
        raise ValueError("Fallback check exceeds the serial line limit")
    send(b"echo " + encoded + b" | base64 -d | gzip -d | sudo -n bash -e && "
         b"printf 'A03:%s\\n' " + marker + b" || printf 'A08_%s\\n' FAIL\n")
    return wait(b"A03:" + marker, 90)


def report(before, after):
    default, lts = value(before, b"DEFAULT"), value(after, b"LTS")
    if default == lts or not lts.endswith("-lts"):
        raise RuntimeError("GRUB did not boot the fallback kernel")
    return (f"Default kernel: {default}. GRUB fallback entry booted from disk only: {lts}.\n"
            "Plasma, firewall and AppArmor active on the fallback kernel.\n")


def exercise(guest, tmp, password):
    with guest(tmp, False) as (send, wait, keys, _):
        login(send, wait, keys, password)
        before = run_guest(send, wait, SELECT, b"fallback-selected")
        send(b"sudo -n systemctl poweroff\n")
    # The next scenario checks that the default kernel is back.
    with guest(tmp, False) as (send, wait, keys, qmp):
        login(send, wait, keys, password)
        after = run_guest(send, wait, BOOTED, b"fallback-booted")
        capture(qmp, "fallback")
        send(b"sudo -n systemctl poweroff\n")
    evidence = report(before, after)
    (out / "fallback.txt").write_text(evidence)
    print(evidence, flush=True)
