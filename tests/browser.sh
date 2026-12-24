#!/usr/bin/env bash
# In a disposable Arch container: the real Brave release, then a real update from a package that claims to be old.
set -euo pipefail
test -f /.dockerenv
python -I /src/packages/brave.py build /tmp/old --stated 1.0.0
python -I /src/packages/brave.py build /tmp/new
cat /tmp/new/brave.json
real=$(python -c 'import json; print(json.load(open("/tmp/new/brave.json"))["version"])')
# This hook fails like Recovery would. The update of one application must not call it.
mkdir -p /etc/pacman.d/hooks
printf '%s\n' '[Trigger]' 'Operation = Upgrade' 'Type = Package' 'Target = *' '[Action]' 'When = PreTransaction' 'Exec = /usr/bin/false' AbortOnFail > /etc/pacman.d/hooks/00-myasec.hook
pacman -U --noconfirm /tmp/old/myasec-brave-1.0.0-1-x86_64.pkg.tar
test "$(pacman -Q myasec-brave)" = "myasec-brave 1.0.0-1"
install -Dm644 /tmp/new/brave-keyring.gpg /usr/share/myasec/brave-keyring.gpg
python -I /src/packages/brave.py update
test "$(pacman -Q myasec-brave)" = "myasec-brave $real-1"
python -I /src/packages/brave.py update | grep -F 'is current'
# No missing library, no script, no scheduled job of Brave.
if ldd /opt/brave.com/brave/brave | grep 'not found'; then exit 1; fi
if pacman -Ql myasec-brave | grep -E '/etc/|cron'; then exit 1; fi
test "$(find /opt/brave.com -perm /6000)" = /opt/brave.com/brave/chrome-sandbox
runuser -u nobody -- env HOME=/tmp/nobody brave-browser --version
useradd -m visitor
cat > /tmp/offline.sh <<'I'
# A new network namespace starts with its loopback down.
python - <<'P'
import fcntl, socket, struct
fcntl.ioctl(socket.socket(), 0x8914, struct.pack("16sH22x", b"lo", 1))
P
if curl -sS --max-time 5 https://brave.com > /dev/null 2>&1; then exit 1; fi
(sleep 3; ps -eo args | grep -- '--no-sandbox' | grep -v grep | cut -c1-200) &
runuser -u visitor -- env HOME=/home/visitor bash < /src/tests/page.sh
I
unshare --net bash /tmp/offline.sh
pacman -R --noconfirm myasec-brave
python -I /src/packages/brave.py update | grep -F 'not installed'
test ! -e /opt/brave.com/brave/brave
echo "Browser: built, updated and removed ($real)"
