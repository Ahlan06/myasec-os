#!/usr/bin/env bash
set -euo pipefail
[[ $EUID == 0 && $(uname -m) == x86_64 ]] || exit 1
stage=$(mktemp -d)
p=$stage/profile
mkdir -p out
cp -a /usr/share/archiso/configs/baseline "$p"
root=$p/airootfs
rm -rf "$root/etc/systemd" "$root/etc/ssh"
printf '%s\n' base linux mkinitcpio mkinitcpio-archiso > "$p/packages.x86_64"
cat >> "$p/profiledef.sh" <<'PROFILE'

iso_name=myasec-os
iso_version=0.1-alpha
iso_label=MYASEC_01
iso_application="Myasec OS 0.1 Alpha"
iso_publisher="Myasec OS <https://github.com/Ahlan06/myasec-os>"
bootmodes=('uefi.systemd-boot')
airootfs_image_type="squashfs"
airootfs_image_tool_options=(-comp zstd -Xcompression-level 5)
PROFILE
sed -i 's/^title .*/title Myasec OS 0.1 Alpha (x86_64, UEFI)/; /^options /s/$/ console=tty0 console=ttyS0,115200n8/' "$p/efiboot/loader/entries/01-archiso-linux.conf"
echo myasec-live > "$root/etc/hostname"
echo 'root::14871::::::' > "$root/etc/shadow"
for unit in getty@tty1 serial-getty@ttyS0; do
  dir="$root/etc/systemd/system/$unit.service.d"
  mkdir -p "$dir"
  cat > "$dir/live.conf" <<'UNIT'
[Service]
ExecStart=
ExecStart=-/usr/bin/agetty --autologin root --noclear %I 115200 linux
UNIT
done
mkdir -p "$root/etc/profile.d"
cat > "$root/etc/profile.d/myasec.sh" <<'WELCOME'
echo 'Myasec OS 0.1 Alpha | Live console | Temporary root session'
echo 'Use poweroff to shut down. No installer is included.'
WELCOME
pacman -Q archiso > out/builder.txt
mkarchiso -v -w "$stage/build" -o "$PWD/out" "$p"
pacman -Q --root "$stage/build/x86_64/airootfs" > out/packages.txt
cd out
sha256sum myasec-os-0.1-alpha-x86_64.iso > SHA256SUMS
