# Myasec OS

An Arch Linux distribution for cybersecurity, DevOps and cloud computing. Built for students and professionals who want a ready-to-use KDE Plasma 6 desktop.

**0.6.1 Alpha** · [Get and verify the ISO](iso/README.md) · [Install in a VM](docs/installation-vm.en.md) · [Guide en français](docs/installation-vm.md) · [Measurements and tested VMs](docs/vm-0.7.en.md)

Use a new, isolated x86-64 UEFI VM with Secure Boot off. Calamares erases the entire selected disk. This experimental build targets disposable virtual disks only.

## 0.6.1 Alpha checks

| What to check | Evidence in the same run’s `alpha-evidence` archive |
| --- | --- |
| ISO filename and checksum | `revision.txt` and `SHA256SUMS` identify the source and image. Verify the extracted ISO before booting. |
| First sign-in | `installation.txt` records offline installation, disk-only boot and both Welcome paths. |
| Network and AppArmor | `network.txt` reports UFW, listener counts and outbound traffic in isolation. `apparmor.txt` records active profiles and the access denial test. |
| Recovery | `recovery.txt` records the running kernels before the change, after it and after restoration. |
| Updates | `updates.txt` records the low-space refusal, signed offline upgrade and final disk-only boot. |

[ISO build and VM run](https://github.com/Ahlan06/myasec-os/actions/runs/51065483126) · [TCP and UDP control run](https://github.com/Ahlan06/myasec-os/actions/runs/51065542853) · [Test conditions and limits](tests/README.md)

- `011475d` passed 41 tests on Linux. QEMU/KVM booted the 0.6.1 image, installed the system, restored the original kernel and booted from disk after a signed offline upgrade.
- `09f60b7` passed 42 tests on Linux using the earlier 0.6 image. The guest detected both loopback controls and no other listeners at sampling time.

Each result applies to its own revision. CI artifacts expire and the ISO has no production signature.

## Recovery

[Myasec Recovery](docs/recovery.en.md) uses the same window as Welcome and Toolbox. New installations in a UEFI VM keep the system, personal files and recovery points on separate Btrfs subvolumes. Boot the live ISO to restore the system. Older layouts are not migrated automatically.

Before creating a point or restoring one, Recovery looks for an exact copy of `/boot/vmlinuz-linux` and a nonempty `modules.dep` in the same version directory under `/usr/lib/modules`. If this check fails, choose another point on the live ISO. On the installed system, check the kernel files before retrying the blocked package transaction. Keep the Pacman hook enabled.

## First sign-in

![Myasec Welcome on the first disk-only login](docs/screens/welcome-en.png)

[Earlier 0.6 Alpha build and QEMU screenshots](https://github.com/Ahlan06/myasec-os/actions/runs/50833026461) · [Optional profiles](https://github.com/Ahlan06/myasec-os/actions/runs/50779953800)

[Myasec Welcome](apps/welcome/main.py) opens after installation. Press **Ctrl + L** to switch between English and French. Both routes work offline.

- **Express setup** takes five screens. Pick the language and keyboard, try the layout, select optional profiles for Toolbox, preview a desktop theme and review your choices.
- **Custom setup** adds five screens for accessibility, regional formats and time zone, networking, hardware information and privacy.

**Apply & Finish** saves the selection. Toolbox lets you review and download profiles later. By default Welcome clears the draft on completion. Sign out and back in for the new Plasma language, keyboard and regional settings. The login screen keeps the keyboard chosen in the installer. There you also pick the system language and, on a world map, the time zone. Myasec's own apps speak English and French.

Close with **Escape** to resume on the next login. **Set Up Later** keeps the draft for manual reopening. On the live ISO, press **Alt + Space** and search for **Myasec Welcome** to preview setup without installing. [Guide en français](docs/welcome.md).

## Discover Myasec OS

![Myasec Tour in the live Plasma session](docs/screens/tour-en.png)

Press **Alt + Space** and search for **Myasec Tour**, or open it from Toolbox. Preview the three desktop themes, learn the shortcuts and inspect a sample capture offline. Use the **FR** button to switch the tour to French. [Guide en français](docs/interface.md) · [QEMU test and original captures](https://github.com/Ahlan06/myasec-os/actions/runs/50549761717).

The [native tour](apps/tour/Main.qml) and Calamares share [Qt Quick components](apps/ui). New contributors can follow the [interface guide](CONTRIBUTING.md#desktop-interface) and run the [offscreen tour test](tests/ui/tour.py).

## Myasec Toolbox

![Myasec Toolbox in the Plasma live session](docs/screens/toolbox-en.png)

[VM test, browser preview and screenshots](https://github.com/Ahlan06/myasec-os/actions/runs/50605300784) · [Profile installation test](https://github.com/Ahlan06/myasec-os/actions/runs/50605300877)

Press **Alt + Space**, type **Myasec Toolbox** and open Wireshark from **Cybersecurity** to inspect three synthetic ARP packets offline. The sidebar organizes 23 launchers into four categories. Use **Ctrl + F** to find a tool, star it for quick access or use **Ctrl + L** to switch between English and French.

[Toolbox](apps/toolbox/web) runs locally inside Qt WebEngine. Generate a standalone, offline browser preview with `python3 apps/toolbox/frontend.py out/Myasec-Toolbox.html`. The same page is available in the alpha-evidence artifact. The preview does not run system commands or install profiles.

The base includes 71 selected packages covering network analysis, local development, DevOps, AWS CLI v2, Azure CLI and Google Cloud CLI. Docker and the SSH server stay stopped. No cloud account is required to boot or check the clients.

After installing in a disposable VM, take a VM snapshot before updates. Enable NAT for downloads, then open **Profiles**. Combine the seven profiles, review the size estimates and choose **Review in Konsole** to see Pacman's full system update and package transaction before confirmation. [Guide en français](docs/logiciels-0.4.md) · [Exact package selection](packages/toolbox.json) · [Optional profile CI](https://github.com/Ahlan06/myasec-os/actions/workflows/profiles.yml).

## Desktop

Open **Myasec Control Center** with **Meta + Shift + C** or the switches next to the clock. The magnifier opens KRunner. Myasec independently adapts designs and code from [PearUI](https://github.com/guruswarupa/PearUI), [GNOME Tahoe](https://github.com/kayozxo/GNOME-macOS-Tahoe) and [Golden Gate for Plasma](https://github.com/lestercorderomurillo/macos-golden-gate-liquid-kde). [Sources, changes and licenses](desktop/credits/SOURCES.md).

Open **Myasec Appearance** in the application menu or dock. Choose Éclipse, Azur or Aurore and apply the theme with or without its wallpaper. All three are also available in KDE Global Themes. [Guide en français](docs/apparence.md).

| Éclipse | Azur | Aurore |
| --- | --- | --- |
| ![Éclipse](desktop/art/Eclipse-preview.png) | ![Azur](desktop/art/Azur-preview.png) | ![Aurore](desktop/art/Aurore-preview.png) |

## Start here

- [Cahier des charges (français)](docs/cahier-des-charges.md) — scope, installation and release requirements
- [Software catalog](profiles/catalog.md) — offline defaults and optional profiles
- [Acceptance tests](tests/README.md) — boot, installation and recovery checks
- [Contributing](CONTRIBUTING.md) — project conventions and verification

## Repository map

| Area | Responsibility |
| --- | --- |
| [iso](iso/README.md) | Archiso build and live session |
| [installer](installer/README.md) | Calamares and target configuration |
| [packages](packages/README.md) | Packaging, licensing and release integrity |
| [apps](apps/README.md) | Desktop applications and first-run experience |

The requirements describe the target release. Development uses English. Welcome, Toolbox and Tour support English and French.

Original Myasec code is licensed under [GPL-3.0-only](LICENSE). Third-party software and assets retain their own licenses.
