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
# Without network and with its sandbox, it must open a page and end by itself.
useradd -m visitor
page='data:text/html,<title>x</title><p>page</p>'
start=$SECONDS
code=0
unshare --net runuser -u visitor -- timeout 100 brave-browser --headless=new --disable-gpu --user-data-dir=/home/visitor/probe --dump-dom "$page" > /tmp/page 2> /tmp/page.log || code=$?
echo "Offline page: exit $code after $((SECONDS - start)) s"
tail -c 3000 /tmp/page.log
head -c 600 /tmp/page
grep -q '<p>page</p>' /tmp/page
test "$code" = 0
pacman -R --noconfirm myasec-brave
python -I /src/packages/brave.py update | grep -F 'not installed'
test ! -e /opt/brave.com/brave/brave
echo "Browser: built, updated and removed ($real)"
