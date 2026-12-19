# Myasec OS visual components

Independent work maintained by Myasec OS. Adaptations dated 2026-12-19.

* [PearUI](https://github.com/guruswarupa/PearUI/tree/a160925ebbe0f1c53451069e80679191c2d9d96c/src/PearUI/ControlCenter) by Guru Swarupa, MIT. Myasec translates the ControlCenterWindow.xaml layout into Plasma QML. Native KDE services replace the Windows radio, volume and presentation APIs.
* [GNOME-macOS-Tahoe](https://github.com/kayozxo/GNOME-macOS-Tahoe/blob/6eb17c244fdefb02e81e77128ac5f1be1bb162ee/generate_accent_variants.py) by Kayozxo, MIT. Its HSV-based accent variants are adapted to the three choices in the GTK selector.
* [Golden Gate](https://github.com/lestercorderomurillo/macos-golden-gate-liquid-kde/blob/fa4932523db6d747f0157dc3a7995826249e9a62/upstream.json) references [Tahoe KDE](https://github.com/lestercorderomurillo/macos-tahoe-liquid-kde/tree/7a8d814a02e6f098e70480507740f808b7031b5f/src/offline/plasmoids/org.kde.mac-tahoe-liquid-kde.controlcenter/contents/ui) by Lester Cordero Murillo. Myasec adapts GlassSlider.qml and the action dispatcher of ControlCommands.qml under GPL-3.0-or-later. The widget follows Plasma colors and uses the Myasec launcher, native device models and Breeze symbols. The two adapted QML files ship as editable sources in the widget directory. Their upstream notices and the GNU GPL are included.
* The login, installer branding, layout and system helpers are maintained in [Myasec OS](https://github.com/Ahlan06/myasec-os). No upstream installer, Windows executable, GNOME extension, Apple font or proprietary symbol collection is installed by these components.

## Myasec Tour, 0.4 Alpha

The presentation references the chapter sequence, carousel controls and finish preview in [baibhavsagar/iPhone-clone at a90f7e1](https://github.com/baibhavsagar/iPhone-clone/tree/a90f7e1bfd26766eeda4110d0bf6f234cd8c71b3/src). That revision has no explicit license for reuse. The native QML implementation is original Myasec code. No upstream JavaScript, CSS, models, photos, videos, fonts or logos are bundled.

The five desktop previews in the tour come from the [Myasec OS 0.4 QEMU run](https://github.com/Ahlan06/myasec-os/actions/runs/50547517083) at fc699be. They are lossless PNG exports of desktop-Eclipse, desktop-Azur, desktop-Aurore, desktop-control-Eclipse and desktop-wireshark. The latter shows three synthetic ARP frames. The desktop palette, icons and wallpapers retain their existing attributions.
