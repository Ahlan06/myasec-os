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
echo '<title>opened</title><p>page</p>' > /home/visitor/page.html
try() {
  local name=$1 net=$2 start=$SECONDS code=0; shift 2
  $net runuser -u visitor -- timeout 40 brave-browser --headless=new --disable-gpu --user-data-dir="/home/visitor/$name" "$@" > /tmp/out 2> /tmp/log || code=$?
  echo "CASE $name: exit $code, $((SECONDS - start)) s, $(wc -c < /tmp/out) bytes"
  grep -v dbus /tmp/log | tail -4 || true
}
off="unshare --net"
try online-data "" --dump-dom 'data:text/html,<p>page</p>'
try online-file "" --dump-dom file:///home/visitor/page.html
try offline-file "$off" --dump-dom file:///home/visitor/page.html
try offline-shot "$off" --screenshot=/home/visitor/shot.png file:///home/visitor/page.html
ls -l /home/visitor/shot.png || true
cat > /tmp/devtools.sh <<'I'
python - <<'P'
import socket, fcntl, struct
s = socket.socket(); r = struct.pack("16sH", b"lo", 0x1)
fcntl.ioctl(s, 0x8914, r)
P
runuser -u visitor -- timeout 40 brave-browser --headless=new --disable-gpu --user-data-dir=/home/visitor/tools --remote-debugging-port=9333 file:///home/visitor/page.html > /dev/null 2>&1 &
for i in {1..30}; do curl -fsS http://127.0.0.1:9333/json 2>/dev/null | grep -E '"(title|url|type)"' && break; sleep 1; done
echo "CASE offline-devtools after $i s"
ps -eo args | grep -oE 'type=[a-z-]+|no-sandbox' | sort | uniq -c
I
$off bash /tmp/devtools.sh
pacman -R --noconfirm myasec-brave
python -I /src/packages/brave.py update | grep -F 'not installed'
test ! -e /opt/brave.com/brave/brave
echo "Browser: built, updated and removed ($real)"
