# Calamares 3.4.2 — VM installation

[Guide en français](../docs/installation-vm.md)

Use only a new, disposable UEFI x86-64 VM with a single empty virtual disk of at least 40 GiB. Never pass through physical disks. Start **Install Myasec OS** from the Plasma application menu, verify the disk, configure the user and confirm. Shut down, eject the ISO and boot the disk. The installed account uses sudo. The live login and launcher are removed.

## Implementation

- `timezones.py` redraws the time zone map as dots before the build. Every pixel keeps its zone, so choosing a city gives the same result as in Calamares.
- `build.sh` checks the upstream source archive against a fixed SHA-256 and compiles the selected Calamares modules. The build cache is keyed by the recipe.
- `overlay.sh` adds the wizard to the live filesystem. The live user can run the fixed launcher without a password.
- `launch` checks the VM and records the target device and disk sequence before showing a warning. The wizard asks for confirmation before changes.
- `main.py` invokes the prepare phase of `deploy`, then sets the Calamares target for the users module. The final shell job builds the initramfs and installs removable-path GRUB without relying on stored EFI boot entries. It also installs the boot files of `linux-lts` as a fallback. GRUB lists it in the first menu and keeps `linux` as the default.
- `deploy` accepts only one writable disk with no partition children or known signatures. These checks do not detect arbitrary raw data. Only use a newly created disk.

The target uses GPT, a 1 GiB FAT32 ESP and a compressed Btrfs filesystem with the `@`, `@home` and `@snapshots` subvolumes described in the [recovery contract](../docs/recovery.en.md). `fstab` mounts them by name. Each installation initializes its own Pacman keyring and enables the recovery hook. The installed system starts `ufw` with incoming connections denied. Ports published by Docker bypass these rules. AppArmor is selected on the kernel command line and loads the profiles of the Arch package at boot. The TShark profile is extended to `.pcap` and `.pcapng` files that the user can already access. The live session does not use it. Manual partitioning, encryption, physical hardware and dual boot are outside this milestone. Calamares asks for the language, the time zone and the keyboard. In the live session KWin follows systemd-localed, so the chosen layout applies at once. The installed console, SDDM and new Plasma accounts use the same layout. Deployment prepares French and US English locales and adds the per-user Welcome autostart entry only to the installed system. [Welcome](../docs/welcome.en.md) sets the keyboard and language for the next Plasma session.
