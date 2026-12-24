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

Booting the ISO to the desktop, checking the offline tools, detecting a 48 GiB disk and shutting down. [Results and captures](https://github.com/Ahlan06/myasec-os/actions/runs/51644251492).

| Software | Virtual hardware | Result |
| --- | --- | --- |
| QEMU 8.2 | Q35, VirtIO display at 1280 × 720, VirtIO disk, 2 cores, 4 GiB | Passed |
| QEMU 8.2 | Q35, VGA display, SATA disk, 4 cores, 8 GiB | Passed |
| QEMU 8.2 | Q35, VGA display, NVMe disk, VMXNET3 network card | Passed |
| QEMU 8.2 | i440FX, VGA display, IDE disk | Passed |
| QEMU 8.2 | “VMware SVGA” display | Failed with the 0.6.1 image, no picture. Not tried again |
| VirtualBox 7.2 | EFI, VMSVGA display, SATA disk | Passed |
| VirtualBox 7.2 | EFI, VBoxSVGA display, SATA disk | Failed: the desktop opens, but some tools do not answer within 45 seconds |

**In VirtualBox, choose VMSVGA.** The desktop and tools are ready in 56 seconds, and shutting down takes 25 seconds. With VBoxSVGA, drawing the desktop keeps almost a whole core busy. The 0.6.1 image still passed this test. The 0.7 image failed it three times out of three, and the cause is not established.

## Limits

- VirtualBox was tried on a Linux host that is itself virtual. Neither Windows nor macOS was used as the host.
- These tests boot the ISO. Full installation is only verified in QEMU with a VirtIO disk.
- VMware, Hyper-V, Proxmox, UTM and physical PCs are not tested.
- A recognized network driver does not prove an Internet connection.
