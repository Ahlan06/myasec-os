# MacTahoe in Myasec OS

The offline data bundle contains the following files from Vince Liuice's projects. Each original license and the supplied contributor notices are included in this directory and installed under /usr/share/licenses.

| Project and revision | Included material | License |
| --- | --- | --- |
| [MacTahoe GTK](https://github.com/vinceliuice/MacTahoe-gtk-theme/tree/1e45e19f510edb8cde18fa84d6cd5319f60b086b) | GTK 3 and 4 stylesheets and supporting images from the normal Light and Dark releases, with file aliases expanded and CSS fallbacks for missing GTK 3 sidebar and thumbnail images | MIT, copyright 2021 WhiteSur Developers |
| [MacTahoe KDE](https://github.com/vinceliuice/MacTahoe-kde/tree/cbf6a1f71b591d143184855d62f6272ce533e7c3) | Kvantum SVG and configuration sources for both variants. Myasec adds Dolphin to the opacity list at build time for legible sidebars on software-rendered displays | LGPL-3.0 |
| [MacTahoe icons](https://github.com/vinceliuice/MacTahoe-icon-theme/tree/839848b9a8a38a92a6936e30c4abe35cc6f2546d) | Selected app, folder and trash SVG sources | GPL-3.0 |

To regenerate the archive, clone these three projects under their original names into a common directory. Ensure each pinned Git object is present. From the Myasec repository root, run `python3 desktop/tahoe/import_theme.py /path/to/checkouts`. This reads the pinned files directly from Git. The ISO build uses the resulting data archive offline. No upstream installers, browser tweaks, fonts, GNOME extensions or login themes are included.
