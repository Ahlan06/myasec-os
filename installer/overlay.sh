#!/usr/bin/env bash
set -euo pipefail
r=$1
cd /src/installer
tar -xf /build/cache/calamares.tar.zst -C "$r"
mod=$(dirname "$(find "$r/usr" -type d -path '*/modules/users' -print -quit)")
test "$mod" != .
mkdir -p "$mod/myasec" "$r/etc/calamares/modules" "$r/usr/local/lib/myasec" "$r/etc/sudoers.d" "$r/usr/share/applications"
cp main.py module.desc "$mod/myasec/"
cp settings.conf "$r/etc/calamares/"
cp *.module "$r/etc/calamares/modules/"
for f in "$r"/etc/calamares/modules/*.module; do mv "$f" "${f%.module}.conf"; done
cp deploy launch "$r/usr/local/lib/myasec/"
echo 'live ALL=(root) NOPASSWD: /usr/bin/bash /usr/local/lib/myasec/launch' > "$r/etc/sudoers.d/10-myasec-live"
find "$r/usr/share/applications" -iname '*calamares*.desktop' -delete
cat > "$r/usr/share/applications/myasec-install.desktop" <<'DESKTOP'
[Desktop Entry]
Type=Application
Name=Install Myasec OS
Name[fr]=Installer Myasec OS
Icon=system-software-install
Exec=sudo -n /usr/bin/bash /usr/local/lib/myasec/launch
Categories=System;
Terminal=false
DESKTOP
brand=$(find "$r/usr" "$r/etc" -path '*/branding/default/branding.desc' -print -quit)
test -n "$brand"
sed -i -E 's/^( +)(productName|shortProductName|bootloaderEntryName):.*/\1\2: Myasec OS/;s/^( +)(versionedName|shortVersionedName):.*/\1\2: Myasec OS 0.3.5 Alpha/;s/^( +)(version|shortVersion):.*/\1\2: 0.3.5 Alpha/' "$brand"
