#!/usr/bin/env bash
set -euo pipefail
mkdir -p /build/cache
cd /build/cache
if [[ ! -s calamares.tar.zst ]]; then
  pacman -S --needed --noconfirm base-devel cmake ninja extra-cmake-modules qt6-tools qt6-translations qt6-declarative qt6-svg kcoreaddons yaml-cpp libpwquality python python-pillow polkit-qt6
  curl -fL --retry 4 https://codeberg.org/Calamares/calamares/releases/download/v3.4.2/calamares-3.4.2.tar.gz -o /tmp/cal.tar.gz
  echo '733bbbb00dc9f84874bd5c22960952f317ea2537565431179fa2152b2fbfdccc  /tmp/cal.tar.gz' | sha256sum -c -
  tar xf /tmp/cal.tar.gz -C /tmp
  cd /tmp/calamares-3.4.2
  # The custom storage job has no partition view to populate the summary.
  sed -i '/Q_EMIT titleChanged/i\    m_message = QStringLiteral("Myasec OS\\n\\nTarget / Cible : %1\\n\\nErase the entire disk / Effacer tout le disque\\nGPT  |  EFI 1 GiB  |  Btrfs  |  GRUB UEFI\\n\\nNo encryption / Sans chiffrement").arg(qEnvironmentVariable("MYASEC_DISK"));' src/modules/summary/Config.cpp
  # Same map as the website: dots, and a label with round ends. The search for the zone is unchanged.
  python /src/installer/timezones.py src/modules/locale/images
  widget=src/modules/locale/timezonewidget/timezonewidget.cpp
  sed -i 's/drawRoundedRect( rect, 3, 3 )/drawRoundedRect( rect.adjusted( -5, -4, 5, -1 ), 10, 10 )/; s/QColor( 40, 40, 40 )/QColor( 36, 37, 59 )/; s/rect.bottom() - 4, m_current/rect.bottom() - 6, m_current/' "$widget"
  grep -q 'rect.adjusted( -5, -4, 5, -1 ), 10, 10' "$widget"
  grep -q 'QColor( 36, 37, 59 )' "$widget"
  skip=$(find src/modules -mindepth 1 -maxdepth 1 -type d -printf '%f\n' | grep -Ev '^(welcome|locale|keyboard|localecfg|users|summary|finished|shellprocess)$' | paste -sd ' ')
  cmake -B build -G Ninja -DCMAKE_BUILD_TYPE=Release -DCMAKE_CXX_FLAGS_RELEASE='-O1 -DNDEBUG' \
    -DCMAKE_INSTALL_PREFIX=/usr -DCMAKE_INSTALL_LIBDIR=lib -DKDE_INSTALL_SYSCONFDIR=/etc \
    -DINSTALL_CONFIG=ON -DBUILD_TESTING=OFF -DSKIP_MODULES="$skip"
  cmake --build build -j 3
  DESTDIR=/tmp/dist cmake --install build
  # CMake skips a module silently when a dependency is missing.
  for m in locale keyboard localecfg; do test -d "/tmp/dist/usr/lib/calamares/modules/$m"; done
  tar -C /tmp/dist -caf /build/cache/calamares.tar.zst .
fi
