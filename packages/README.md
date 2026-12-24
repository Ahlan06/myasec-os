# Packaging policy

Prefer signed Arch packages. Keep reviewed Myasec build recipes here when needed. Record upstream URL, immutable revision, checksum, license, source availability, dependencies and maintainer for each addition. Build in a clean environment. Sign package and repository metadata before publication.

AUR recipes require explicit review and opt-in. Never run downloaded setup scripts on first login. Keep non-redistributable assets, vendor credentials and signing keys out of images. Check fonts, icons and wallpapers independently of code licenses.

## Brave

The browser is `myasec-brave`, made by `brave.py` from Brave's official Debian repository. Arch has no official package.

- Trust starts at the fingerprints of Brave's release keys, written in `brave.py`. The signature covers the package list, which covers the archive.
- The archive is repackaged as it is. Its scripts are not executed and its own update job is left out. Only Chromium's sandbox helper is setuid, as in the official package.
- `myasec-browser.timer` looks for a new version every day on the installed system, with the same checks, and installs it as root with Pacman. This does not create a Recovery point. Remove the package to stop it.
- When Brave changes its keys, updates stop until Myasec OS ships the new fingerprint. `journalctl -u myasec-browser` says so.
- `out/brave.txt` records the version, address and checksum used in an ISO.

The browser is licensed under MPL-2.0. The name and logo belong to Brave Software. Review its trademark terms before a public release.
