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
# Live session only: KWin takes its keyboard from systemd-localed, which the installer sets.
mkdir -p "$r/etc/systemd/user/plasma-kwin_wayland.service.d"
printf '[Service]\nExecStart=\nExecStart=/usr/bin/kwin_wayland_wrapper --xwayland --locale1\n' \
    > "$r/etc/systemd/user/plasma-kwin_wayland.service.d/myasec-locale1.conf"
cat > "$r/usr/share/applications/myasec-install.desktop" <<'DESKTOP'
[Desktop Entry]
Type=Application
Name=Install Myasec OS
Name[fr]=Installer Myasec OS
Icon=myasec
Exec=sudo -n /usr/bin/bash /usr/local/lib/myasec/launch
Categories=System;
Terminal=false
DESKTOP
brand=$(find "$r/usr" "$r/etc" -path '*/branding/default/branding.desc' -print -quit)
test -n "$brand"
version="$(cat /src/iso/VERSION) Alpha"
sed -i -E 's/^( +)(productName|shortProductName|bootloaderEntryName):.*/\1\2: Myasec OS/;s/^( +)(versionedName|shortVersionedName):.*/\1\2: Myasec OS '"$version"'/;s/^( +)(version|shortVersion):.*/\1\2: '"$version"'/' "$brand"
dir=$(dirname "$brand")
cp show.qml stylesheet.qss "$dir/"
sed -i "s/@VERSION@/$version/" "$dir/show.qml"
cp /src/desktop/art/Eclipse-preview.png "$dir/eclipse.png"
sed -i -E '
  s/"squid.png"/"mark.svg"/g
  s/"languages.png"/"eclipse.png"/
  s/#292F34/#20203A/g
  s/#D35400/#AFA6FF/g
  s|https://calamares.io/|https://github.com/Ahlan06/myasec-os/|
' "$brand"
# The live session never boots the fallback kernel. Without this, archiso would copy its boot
# files twice into the image. The installer rebuilds them from the package.
mkdir -p "$r/root"
cat > "$r/root/customize_airootfs.sh" <<'CUSTOMIZE'
#!/usr/bin/bash
rm -f /boot/vmlinuz-linux-lts /boot/initramfs-linux-lts*.img
CUSTOMIZE
