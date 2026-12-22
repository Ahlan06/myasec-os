[Français](recovery.md) · **English**

# Myasec Recovery · 0.6.1 Alpha

On an x86-64 UEFI VM, a new installation creates the three Btrfs subvolumes that Recovery needs. If an older installation uses a single root, Recovery reports the missing volumes and leaves the disk untouched.

## Using it on a compatible system

- In Plasma, start **Myasec Recovery** with **Alt + Space**. Click **Create a point** or press **Ctrl + N** in the list of points. KDE asks for administrator authorization. If you cancel, the list comes back and no point is created. Dates are shown in UTC.
- Before packages are upgraded or removed, a Pacman hook creates a read-only point. The transaction stops if the point cannot be created or if less than 2 GiB is free. This is a minimum reserve and does not guarantee room for the whole transaction.
- To restore, shut the VM down, boot from the [verified 0.6.1 ISO](installation-vm.en.md#verify-the-image) and leave the installed disk unmounted. Open **Myasec Recovery**, select a point and check the date and partition. **Cancel** is the default choice.
- After confirming, shut the VM down, eject the ISO and boot from the disk. The files in your home folder stay as they are now. The previous system is kept as another point.

Points are stored on the same disk. Keep a separate backup. Old points are not removed automatically yet. A restore covers the system and the content of /boot outside the EFI partition. It repairs neither a damaged disk nor the EFI loader. Only use your own test disks and points you trust.

## If Recovery blocks an operation

Before creating a point, Recovery compares the boot kernel with the `vmlinuz` file of each version installed under `/usr/lib/modules`. The matching folder must also hold a non-empty `modules.dep` file. The LTS fallback kernel, `vmlinuz-linux-lts`, is checked the same way when present. Points created before it was added stay usable. Recovery repeats this check on the point you select from the ISO, then on the copy that will become the new root.

- **From the ISO**, if the kernel or its index is missing, refresh the list and choose another point you trust. The first check is read-only.
- **On the installed system**, if Pacman reports a mismatch, check the files listed before running the transaction again. If you cannot repair the kernel files, back up your data and use an earlier point from the ISO. Keep the Pacman hook enabled.
- **If only the LTS kernel is at fault**, delete `vmlinuz-linux-lts` and `initramfs-linux-lts.img` from `/boot`, then reinstall the `linux-lts` package with Pacman. Only do this if the current kernel boots.
- **If the volume is full**, free space until at least 2 GiB is available, and plan room for the packages too. If another operation is running, wait for it to finish.

## If the current kernel no longer boots

At startup, the GRUB menu shows an entry ending in **linux-lts**. Select it to use the fallback kernel, then restore a point from the ISO or repair the update. The current kernel stays the default. Only new installations have this entry.

## Contract with the installer

On a GPT virtual disk, the first partition is EFI and the second Btrfs. The three subvolumes below must have stable names and be owned by root. Boot and mounts must use the root's name, with no fixed numeric ID.

| Subvolume | Mount | Role |
| --- | --- | --- |
| `@` | `/` | System, kernel, initramfs, modules and Pacman database |
| `@home` | `/home` | Personal data, outside restores |
| `@snapshots` | `/.snapshots` | Listable folder, each point private with mode 0700 |

The EFI partition is mounted on `/boot/efi`. The files `/etc/myasec-layout` and `/.snapshots/.myasec-v1` each hold the Btrfs filesystem UUID followed by a line break. Only a compatible installation should enable `/usr/share/myasec/recovery/00-myasec.hook` in `/etc/pacman.d/hooks/`.

## Validation

Scenario A08 boots an offline VM from the disk that Calamares created. It installs a signed Arch Linux LTS kernel together with the update of a marker package. On this disposable disk only, the test replaces the boot files with those of the LTS kernel, reboots without external media and records the running version.

After restoring from the ISO, the test requires another boot without the ISO on the original kernel. It checks the boot file checksums, the modules, the Pacman database, a recent personal file and the previous system. The `recovery.txt` report in the `alpha-evidence` archive gives the observed versions. An upgrade of the `linux` package itself is tested separately. Power cuts and physical disks are not covered.

See also [Btrfs subvolumes](https://btrfs.readthedocs.io/en/latest/Subvolumes.html), [Pacman hooks](https://man.archlinux.org/man/alpm-hooks.5.en) and [atomic renaming](https://man7.org/linux/man-pages/man2/rename.2.html).
