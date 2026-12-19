#!/usr/bin/env bash
# Run only in the disposable CI container. User sessions keep every pacman prompt.
set -eu
test -e /.dockerenv
pacman -Syu --noconfirm archlinux-keyring python
dest=/usr/share/myasec/toolbox
mkdir -p "$dest"
cp /src/apps/toolbox/{catalog,install}.py /src/packages/toolbox.json "$dest/"
cd "$dest"
read -ra profiles <<< "$(python -c 'from catalog import *; print(*load(Path("toolbox.json"))["profiles"])')"
test "${#profiles[@]}" = 7
# Accept pacman's default answers only in this test, including provider selection.
yes '' | python -I install.py "${profiles[@]}"
python - <<'PY'
from catalog import load, resolve, Path
import subprocess
profiles = load(Path("toolbox.json"))["profiles"]
subprocess.run(["pacman", "-Q", *resolve(profiles, profiles)], check=True)
PY
# Running an overlapping selection again must be harmless.
yes '' | python -I install.py cyber blue cyber
