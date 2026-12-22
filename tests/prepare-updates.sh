#!/usr/bin/env bash
# Called from the Arch test-media container, never from the OS build.
set -euo pipefail
export LC_ALL=C
test -s /iso-packages
mkdir updates
cd updates

# SHA-256 from the 2026-12-14 Arch Linux Archive core database. Use an older
# signed package so even a freshly built rolling ISO has a real upgrade to do.
old=linux-7.3.8.arch1-1-x86_64.pkg.tar.zst
mkdir baseline
cd baseline
for name in "$old" "$old.sig"; do
    curl -fsSL --proto '=https' --retry 3 "https://archive.archlinux.org/packages/l/linux/$name" -o "$name"
done
printf '%s  %s\n' 2c9f4ee952d896612d1ed42837e388028339443666916f5dc0c3574c5683c121 "$old" > SHA256SUMS
printf '%s  %s\n' 5e8732b6de404556ddcbb495548de4b4b538decf3a1cfdd485b0a4cb1550991c "$old.sig" >> SHA256SUMS
sha256sum -c SHA256SUMS
pacman-key --verify "$old.sig" "$old"
cd ..

# Keep the complete sync indexes. Stage only packages that differ from the
# installation image, plus linux and a removable utility. Never ignore updates.
cp /var/lib/pacman/sync/{core,extra}.db .
pacman -Sl core extra > ../repo-list
mapfile -t targets < <(awk 'NR==FNR { installed[$1]=$2; next }
    ($2 in installed && installed[$2] != $3) || $2=="linux" || $2=="tree" { print $1 "/" $2 }' \
    /iso-packages ../repo-list)
test "${#targets[@]}" -ge 2
pacman -Swdd --noconfirm "${targets[@]}"
pacman -Spdd --print-format '%h %f' "${targets[@]}" > ../digests
while read -r hash file; do
    [[ $hash =~ ^[0-9a-f]{64}$ && $file != */* && $file == *.pkg.tar.zst ]]
    cp "/var/cache/pacman/pkg/$file" .
    printf '%s  %s\n' "$hash" "$file" | sha256sum -c -
    if test -s "/var/cache/pacman/pkg/$file.sig"; then
        cp "/var/cache/pacman/pkg/$file.sig" .
    fi
done < ../digests
sha256sum core.db extra.db ./*.pkg.tar.zst > SHA256SUMS
