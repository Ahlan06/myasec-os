[Français](vm-0.7.md) · **English**

# Myasec OS 0.7 Beta · measurements and virtual machines

Results from December 24, 2026 with the 0.7 image. They describe GitHub Actions virtual machines, with no graphics card or physical disk. Your computer will give other figures.

## Resources of the base system

QEMU/KVM VM with 2 cores and 4 GiB, VirtIO disk, no network. Median of three boots of the installed system. [Full measurement](https://github.com/Ahlan06/myasec-os/actions/runs/51638942625), file `performance.json` in the `alpha-evidence` archive.

| Measurement | Result |
| --- | --- |
| Image to download | 2.83 GiB |
| ISO, power on to desktop | 23.2 s |
| Installation, from the confirmation to the end | 88 s |
| Installed system, power on to login prompt | 15.9 s, GRUB delay included |
| Password to desktop | 1.6 s |
| Memory in use, one minute after the desktop opens | 1,031 MiB |
| Idle processor | 0.3% busy |
| Disk in use, compressed by Btrfs | 4.64 GiB for 912 packages |

The desktop (`plasmashell`, 353 MiB) and the display (`kwin_wayland`, 234 MiB) take the largest share of memory. Optional profiles are not counted. The 2-core, 4 GiB minimum is therefore enough for the base system.

## Virtual machines tried

Booting the ISO to the desktop, checking the offline tools, detecting a 48 GiB disk and shutting down. [Results and captures](https://github.com/Ahlan06/myasec-os/actions/runs/51663141807) with the 0.7 ISO built from `main`.

| Software | Virtual hardware | Result |
| --- | --- | --- |
| QEMU 8.2 | Q35, VirtIO display at 1280 × 720, VirtIO disk, 2 cores, 4 GiB | Passed |
| QEMU 8.2 | Q35, VGA display, SATA disk, 4 cores, 8 GiB | Passed |
| QEMU 8.2 | Q35, VGA display, NVMe disk, VMXNET3 network card | Passed |
| QEMU 8.2 | i440FX, VGA display, IDE disk | Passed |
| QEMU 8.2 | “VMware SVGA” display | Failed with the 0.6.1 image, no picture. Not tried again |
| VirtualBox 7.2 | EFI, VMSVGA display, SATA disk | Passed |
| VirtualBox 7.2 | EFI, VBoxSVGA display, SATA disk | Avoid: the desktop opens, but it is very slow (see below) |

**In VirtualBox, choose VMSVGA.** The desktop and tools are ready in 34 to 56 seconds, and shutting down takes 13 to 17 seconds with the 0.7 image.

### Why VBoxSVGA fails

With the `vboxvideo` driver, KWin redraws the screen without pause, even when nothing moves. It keeps about one core of the two busy. Everywhere else it stays at 0%. Some tools then exceed the 45 seconds allowed by the test, mostly `aws` and `ansible`. In one run with the image without Brave, `aws` took 103 seconds, then 0.5 seconds once the desktop was stopped.

| Image | Share of a core used for drawing | Tools under 45 s |
| --- | --- | --- |
| [Published 0.6.1](https://github.com/Ahlan06/myasec-os/actions/runs/51657598175), without Brave | 92% | Yes |
| [Last image without Brave](https://github.com/Ahlan06/myasec-os/actions/runs/51657616898) | 108% | Yes |
| [0.7](https://github.com/Ahlan06/myasec-os/actions/runs/51655680841) | 81% | No |

- The fault was already in 0.6.1. It comes neither from Brave nor from the Myasec panels and widgets: it stays when all of them are removed. It does not come from the resolution either: QEMU at 1024 × 768 does not have it.
- The exact fault in KWin or in the `vboxvideo` driver is not identified, so it is not fixed.
- In total, images with Brave failed this test 6 times out of 8, and images without it 0 times out of 7. Yet seven duration measurements per image show no slowdown with 0.7. The speed of GitHub machines varies a lot. A worsening with 0.7 is therefore likely, but its cause is not demonstrated.

### Shutting down in VirtualBox

The shutdowns of more than 80 seconds published earlier came from the test: a shell stayed open on the serial port, and systemd waited 90 seconds for it. Without that shell, shutting down takes 10 to 17 seconds, with 0.6.1 as with 0.7. A VirtualBox VM has no serial port by default.

## Limits

- VirtualBox was tried on a Linux host that is itself virtual. Neither Windows nor macOS was used as the host.
- These tests boot the ISO. Full installation is only verified in QEMU with a VirtIO disk.
- Shutting down a VirtualBox VM without a serial port could not be measured: the virtual power button did not turn it off within four minutes. The cause was not looked into.
- VMware, Hyper-V, Proxmox, UTM and physical PCs are not tested.
- A recognized network driver does not prove an Internet connection.
