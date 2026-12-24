# Brave opens a local page, without network, and keeps web pages in Chromium's sandbox.
# Sent as text to the test machines. Brave never answers --dump-dom, so its debugging port is read instead.
dir=$(mktemp -d)
echo '<title>opened</title>' > "$dir/page.html"
brave-browser --headless=new --disable-gpu --user-data-dir="$dir/profile" --remote-debugging-port=9333 "file://$dir/page.html" < /dev/null > /dev/null 2>&1 &
brave=$!
trap 'kill $brave; wait $brave; rm -rf "$dir"' EXIT 2> /dev/null
for i in {1..45}; do
  curl -fsS http://127.0.0.1:9333/json 2> /dev/null | grep -q '"title": "opened"' && break
  sleep 1
done
test "$i" -lt 45 || { echo 'Brave: no page'; exit 1; }
count=0
for pid in $(pgrep -u "$UID" -f 'type=[r]enderer'); do
  # A system call filter, and process numbers of its own.
  grep -q '^Seccomp:[[:space:]]*2' "/proc/$pid/status" && test "$(awk '/^NSpid:/ { print NF }' "/proc/$pid/status")" -gt 2 || { echo 'Brave: page outside the sandbox'; exit 1; }
  count=$((count + 1))
done
test "$count" -gt 0 || { echo 'Brave: no page process'; exit 1; }
echo "Brave: page opened, $count sandboxed"
