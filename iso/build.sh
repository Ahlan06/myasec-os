#!/usr/bin/env bash
set -euo pipefail
[[ $EUID == 0 && $(uname -m) == x86_64 ]] || exit 1
stage=$(mktemp -d)
p=$stage/profile
mkdir -p out
cp -a /usr/share/archiso/configs/baseline "$p"
root=$p/airootfs
rm -rf "$root/etc/systemd" "$root/etc/ssh"
cp "$(dirname "$0")/packages.x86_64" "$p/packages.x86_64"
cat >> "$p/profiledef.sh" <<'PROFILE'

file_permissions["/etc/gshadow"]="0:0:400"
file_permissions["/usr/bin/calamares"]="0:0:755"
file_permissions["/etc/sudoers.d/10-myasec-live"]="0:0:440"
iso_name=myasec-os
iso_version=0.5.1-alpha
iso_label=MYASEC_051
iso_application="Myasec OS 0.5.1 Alpha"
iso_publisher="Myasec OS <https://github.com/Ahlan06/myasec-os>"
bootmodes=('uefi.systemd-boot')
airootfs_image_type="squashfs"
airootfs_image_tool_options=(-comp zstd -Xcompression-level 5)
PROFILE
sed -i 's/^title .*/title Myasec OS 0.5.1 Alpha (x86_64, UEFI)/; /^options /s/$/ copytoram=n console=tty0 console=ttyS0,115200n8/' "$p/efiboot/loader/entries/01-archiso-linux.conf"
echo myasec-live > "$root/etc/hostname"
cat > "$root/etc/passwd" <<'USERS'
root:x:0:0:root:/root:/bin/bash
live:x:1000:1000:Myasec Live:/home/live:/bin/bash
USERS
# A private group avoids relying on the historical GID of the users group.
printf '%s\n' 'root:x:0:root' 'live:x:1000:' > "$root/etc/group"
printf '%s\n' 'root:::root' 'live:!::' > "$root/etc/gshadow"
printf '%s\n' 'root:!:14871::::::' 'live::14871::::::' > "$root/etc/shadow"
units=$root/etc/systemd/system
mkdir -p "$units/serial-getty@ttyS0.service.d" "$root/etc/sddm.conf.d" "$root/etc/profile.d"
ln -s /usr/lib/systemd/system/sddm.service "$units/display-manager.service"
ln -s /usr/lib/systemd/system/graphical.target "$units/default.target"
mkdir -p "$units/multi-user.target.wants" "$units/bluetooth.target.wants"
ln -s /usr/lib/systemd/system/NetworkManager.service "$units/multi-user.target.wants/"
ln -s /usr/lib/systemd/system/bluetooth.service "$units/bluetooth.target.wants/"
cat > "$root/etc/sddm.conf.d/live.conf" <<'SDDM'
[Autologin]
User=live
Session=plasma.desktop
SDDM
cat > "$units/serial-getty@ttyS0.service.d/live.conf" <<'UNIT'
[Service]
ExecStart=
ExecStart=-/usr/bin/agetty --autologin live --noclear %I 115200 linux
UNIT
echo "echo 'Myasec OS 0.5.1 Alpha | Live console'" > "$root/etc/profile.d/myasec.sh"
bash /src/installer/overlay.sh "$root"
python /src/desktop/install.py "$root"
python /src/packages/stage.py "$p"
g++ -std=c++20 -O2 -fPIC -shared /src/apps/toolbox/blur.cpp -I/usr/include/KF6/KWindowSystem \
  $(pkg-config --cflags --libs Qt6Gui) -lKF6WindowSystem -o "$root/usr/share/myasec/toolbox/blur.so"
# Resolve the union with all image packages to catch incompatible combinations.
mapfile -t requested < <(cat "$p/packages.x86_64" out/toolbox-profiles.txt)
pacman -Sp --noconfirm --print-format '%n %v' "${requested[@]}" > out/profile-resolution.txt
pacman -Q archiso > out/builder.txt
mkarchiso -v -w "$stage/build" -o "$PWD/out" "$p"
fs=$stage/build/x86_64/airootfs
test -f "$fs/usr/share/wayland-sessions/plasma.desktop"
test -x "$fs/usr/bin/calamares"
test "$(chroot "$fs" /usr/bin/id -gn live)" = live
chroot "$fs" /usr/bin/ldd /usr/bin/calamares > out/installer-libs.txt
if grep -q "not found" out/installer-libs.txt; then cat out/installer-libs.txt; exit 1; fi
pacman -Q --root "$fs" > out/packages.txt
chroot "$fs" /usr/bin/bash -ec 'for tool in wireshark aws az gcloud; do command -v "$tool"; done'
grep '^plasma-desktop 6\.' out/packages.txt
cd out
sha256sum myasec-os-0.5.1-alpha-x86_64.iso > SHA256SUMS
