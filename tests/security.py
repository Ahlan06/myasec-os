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
# The fusermount3 profile withholds these two capabilities on purpose (LP: #2122161), and logs it
# at each mount. It also refuses the private copy of "/" in which the helper looks for a mount
# left by a crashed program, so that one is not cleaned up automatically.
# Accept these only if the document portal can still unmount and mount its folder.
doc=/run/user/$(id -u tester)/doc
trap 'journalctl -b --no-pager -o cat _COMM=xdg-document-po | tail -5; findmnt -rno TARGET,FSTYPE | grep fuse' ERR
systemctl --user -M tester@ restart xdg-document-portal.service
# The service counts as started before its mount. This call only answers after it.
busctl --user -M tester@ --timeout=20 call org.freedesktop.portal.Documents \
    /org/freedesktop/portal/documents org.freedesktop.portal.Documents GetMountPoint > /dev/null
findmnt -rno TARGET -t fuse.portal | grep -qx "$doc"
runuser -u tester -- test -d "$doc/by-app"
trap 'echo "AppArmor check failed at line $LINENO"' ERR
echo ARMOR_FUSE
sleep 1
denials() {
    journalctl -b -k --no-pager -o cat | grep 'apparmor="DENIED"' |
        grep -vE 'operation="capable" .*profile="fusermount3" .*capname="(dac_override|setuid)"' |
        grep -vE 'operation="mount" .*profile="fusermount3" name="/" ' || true
}
# Denials during the setup, the desktop session and the offline tools checked before.
denied() { denials | wc -l; }
# Name what was blocked: profile, operation and path, without the other fields.
denials |
    grep -oE '(operation|profile|name)="[^"]*"' | paste -sd ' ' | sed 's/ operation=/\noperation=/g' |
    sort -u | head -12 | sed -n 's/^./ARMOR_LOG &/p' || true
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
    if b"ARMOR_FUSE" not in output:
        raise RuntimeError("The document portal was not checked under its AppArmor profile")
    if b"ARMOR_BLOCKED" not in output:
        raise RuntimeError("AppArmor did not block the probe")
    return (f"AppArmor active, {values[b'ENFORCED']} profiles enforced, no unexpected denial during the session.\n"
            "The fusermount3 profile refuses two capabilities and the cleanup of mounts left by a crash.\n"
            "The document portal still unmounts and mounts.\n"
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
