#!/usr/bin/env bash
# Run only in the CI Arch container. This CD never goes into the live image.
set -euo pipefail
export LC_ALL=C
dest=$PWD
work=$(mktemp -d)
cd "$work"
mkdir media
package=$(pacman -Spdd --print-format '%f' core/linux-lts)
digest=$(pacman -Spdd --print-format '%h' core/linux-lts)
signature=$(pacman -Spdd --print-format '%g' core/linux-lts)
[[ $package == linux-lts-*-x86_64.pkg.tar.zst && $digest =~ ^[0-9a-f]{64}$ ]]
pacman -Swdd --noconfirm core/linux-lts
cd media
cp "/var/cache/pacman/pkg/$package" .
printf '%s  %s\n' "$digest" "$package" > SHA256SUMS
sha256sum -c SHA256SUMS
# Some repository databases carry the detached signature, others serve it separately.
if test -s "/var/cache/pacman/pkg/$package.sig"; then
    cp "/var/cache/pacman/pkg/$package.sig" .
elif [[ $signature =~ ^[A-Za-z0-9+/]{64,}={0,2}$ ]]; then
    printf '%s' "$signature" | base64 -d > "$package.sig"
else
    curl -fsSL --proto '=https' --retry 3 "https://geo.mirror.pkgbuild.com/core/os/x86_64/$package.sig" -o "$package.sig"
fi
pacman-key --verify "$package.sig" "$package"
bash /tests/prepare-updates.sh
xorriso -as mkisofs -quiet -R -V MYASEC_A08 -o "$dest/kernel.iso" .
