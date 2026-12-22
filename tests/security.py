"""A09, AppArmor. Runs only inside the installed, throwaway QEMU system."""
import base64
import gzip
import re

from boot import out

# Loaded profiles prove nothing alone. A copy of cat gets a temporary profile, reads
# a file, then loses access to it although the file permissions still allow it.
CHECKS = r"""
export LC_ALL=C
test "$(systemd-detect-virt --vm)" != none
grep -qw apparmor /sys/kernel/security/lsm
systemctl is-enabled --quiet apparmor.service
systemctl is-active --quiet apparmor.service
aa-enabled --quiet
echo "ARMOR_ENFORCED=$(aa-status --enforced)"
# Denials during the setup, the desktop session and the offline tools checked before.
denied() { journalctl -b -k --no-pager -o cat | grep -c 'apparmor="DENIED"' || true; }
# Name what was blocked: profile, operation and path, without the other fields.
journalctl -b -k --no-pager -o cat | grep 'apparmor="DENIED"' |
    grep -oE '(operation|profile|name)="[^"]*"' | paste -sd ' ' | sed 's/ operation=/\noperation=/g' |
    sort -u | head -12 | sed 's/^/ARMOR_LOG /' || true
before=$(denied)
echo "ARMOR_DENIED=$before"

work=$(mktemp -d /var/tmp/armor.XXXXXXXX)
probe=$work/probe
cleanup() { apparmor_parser -R "$work/profile" 2>/dev/null || true; rm -rf -- "$work"; }
trap cleanup EXIT
chmod 755 "$work"
cp /usr/bin/cat "$probe"
echo readable > "$work/file"
chmod 644 "$work/file"
policy() {
    printf 'include <tunables/global>\nprofile myasec-probe %s {\n  include <abstractions/base>\n  %s mr,\n  %s\n}\n' \
        "$probe" "$probe" "$1" > "$work/profile"
    apparmor_parser -r -K "$work/profile"
}
policy "$work/file r,"
test "$(runuser -u tester -- "$probe" "$work/file")" = readable
policy ""
if runuser -u tester -- "$probe" "$work/file" 2>/dev/null; then exit 1; fi
test "$(runuser -u tester -- cat "$work/file")" = readable
sleep 1
test "$(denied)" -gt "$before"
echo ARMOR_BLOCKED
"""


def summary(output):
    values = {}
    for label in (b"ENFORCED", b"DENIED"):
        found = re.findall(rb"ARMOR_" + label + rb"=(\d{1,5})\r*\n", output)
        if len(found) != 1:
            raise RuntimeError(f"Missing AppArmor evidence: {label.decode()}")
        values[label] = int(found[0])
    if not values[b"ENFORCED"]:
        raise RuntimeError("No AppArmor profile is enforced")
    if values[b"DENIED"]:
        log = b"\n".join(re.findall(rb"ARMOR_LOG [ -~]+", output)).decode()
        raise RuntimeError("AppArmor blocked something during a normal session\n" + log)
    if b"ARMOR_BLOCKED" not in output:
        raise RuntimeError("AppArmor did not block the probe")
    return (f"AppArmor active, {values[b'ENFORCED']} profiles enforced, no denial during the session.\n"
            "A probe was allowed, then blocked by its profile. No Myasec application has its own profile.\n")


def verify(send, wait):
    payload = "set -euo pipefail\ntrap 'echo \"AppArmor check failed at line $LINENO\"' ERR\n" + CHECKS
    encoded = base64.b64encode(gzip.compress(payload.encode()))
    if len(encoded) > 3500:
        raise ValueError("AppArmor check exceeds the serial line limit")
    send(b"echo " + encoded + b" | base64 -d | gzip -d | sudo -n bash -e && "
         b"printf 'A03:%s\\n' apparmor || printf 'A08_%s\\n' FAIL\n")
    report = summary(wait(b"A03:apparmor", 90))
    (out / "apparmor.txt").write_text(report)
    print(report, flush=True)
