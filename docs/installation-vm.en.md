[Français](installation-vm.md) · **English**

# Myasec OS 0.7 Beta — installing in a VM

This experimental version installs KDE Plasma 6 offline on a **new virtual disk**. Data stays after you remove the ISO. The live session remains temporary.

On a new virtual disk, the installer keeps the system, personal files and [Btrfs recovery points](recovery.en.md) apart. Keep the ISO so you can restore the system. Older installations are not converted automatically.

## Verify the image

Download `myasec-os-0.7-beta-x86_64` from a successful [ISO build](https://github.com/Ahlan06/myasec-os/actions/workflows/alpha.yml) and extract the ZIP. Keep `myasec-os-0.7-beta-x86_64.iso` and `SHA256SUMS` together. In that folder, run `shasum -a 256 -c SHA256SUMS` on macOS or `sha256sum -c SHA256SUMS` on Linux. Stop if the check fails. The checksum detects damaged files. The alpha has no publisher signature.

## Prepare an isolated VM

1. Create a **new** VM. On an Apple Silicon Mac, choose **Emulate → Linux** in UTM, then **x86_64** and Q35.
2. Turn UEFI on and Secure Boot off for this VM. Give it at least 4 GiB of memory and 2 cores. Use a VirtIO display without 3D acceleration.
3. Add **a single empty 48 GiB VirtIO disk**, then mount the verified ISO in a CD/DVD drive. Put that drive first in the boot order.
4. Leave the network, shared folders and USB devices disconnected. Never attach a physical disk, an old VM or a file that holds data.

## Install

1. Boot from the ISO and wait for Plasma. x86-64 emulation on an ARM Mac can take several minutes.
2. Open the application menu and search for **Install Myasec OS**.
3. Check the disk shown. Cancel if in doubt. After the final confirmation, the whole disk is partitioned as GPT, with a 1 GiB EFI partition and Btrfs for the rest.
4. In Calamares, choose the language, the time zone on the world map and the keyboard layout, then your name, user name, computer name and a unique password. The layout applies immediately, so you can try it before typing a password. Myasec's own apps exist in English and French only.
5. Read the summary, confirm the installation and wait for the last screen. Untick “Restart now”, click “Done”, shut the VM down, eject the ISO and boot from the disk.
6. Sign in with the account you created. [Myasec Welcome](welcome.en.md) opens: choose **Express setup** for the essential settings, **Custom setup** for every option, or **Set Up Later**. **Ctrl + L** switches between English and French. Both routes work offline. The login screen keeps the keyboard chosen during installation. The layout chosen in Welcome only affects the Plasma session.

## Try the software

Open **Myasec Toolbox** with Alt + Space. The [software guide](logiciels-0.4.en.md) explains how to open a sample capture and check the cloud clients offline, then add profiles on the installed system.

The **Brave** browser is in the dock. To use it, connect the VM to the internet after the installation. On the installed system it updates every day from [Brave's signed files](../packages/README.md#brave), without creating a Recovery point.

## Limits

This beta targets x86-64 UEFI VMs. It has no dual boot, resizing, encryption or installation on a physical SSD. Detecting partitions and signatures does not guarantee that a disk is empty. If the installation fails after partitioning, keep the VM for diagnosis and try again with a new virtual disk.

The live session logs are in `/var/log/myasec-launch.log` and `/var/log/myasec-install.log`. Check their content before you share them.
