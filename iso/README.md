# Myasec OS 0.6.1 Alpha — live desktop

This experimental x86-64 image boots in UEFI mode with Secure Boot disabled. It starts the Myasec Plasma 6 desktop on Wayland via SDDM and a serial console as the temporary unprivileged user live. Root is locked. Use an isolated VM without shared folders, networking or attached disks. For installation use a separate new disk as described in the [installation guide](../docs/installation-vm.md). There is no production signing.

## Generate and retrieve the ISO

1. Open [Actions → Myasec OS 0.6.1 Alpha](https://github.com/Ahlan06/myasec-os/actions/workflows/alpha.yml). Select **Run workflow** on main. Pushes to main affecting the build, workflow or VM test also trigger it.
2. Open a successful run. Download **myasec-os-0.6.1-alpha-x86_64** under Artifacts and extract the ZIP. It contains `myasec-os-0.6.1-alpha-x86_64.iso` and `SHA256SUMS`. GitHub may require sign-in. These are temporary CI artifacts.
3. In the extracted directory run `sha256sum -c SHA256SUMS` on Linux or `shasum -a 256 -c SHA256SUMS` on macOS. A matching digest checks integrity, not publisher identity.
4. Download **alpha-evidence** for the source revision, package manifest, builder version and both serial logs. The evidence also includes package metadata, the combined profile resolution, Toolbox and Wireshark captures and disk-only installation results. The setup images cover Express in a temporary disk overlay and Custom across three logins on the original disk, including interruption and resume. Failed runs may have partial evidence.

## Manual test with UTM on Apple Silicon

Choose **Emulate → Linux**, architecture x86_64, Q35, UEFI enabled, Secure Boot off, 2 CPU cores and 4096 MiB RAM. Mount the extracted ISO as a removable CD/DVD. For a live-only test, remove the hard disk and network adapter. For Calamares, attach a new 48 GiB VirtIO disk. Use emulation because the guest architecture differs from the host. First boot may take several minutes.

Open Dolphin, then launch Konsole and run:

```sh
uname -m
uname -n
test -d /sys/firmware/efi && echo UEFI
systemctl poweroff
```

Expect x86_64, myasec-live and UEFI. Start again with the same ISO. No changes should survive shutdown.

## CI test

The workflow uses a disposable Ubuntu runner, privileged Arch Linux build container and QEMU with KVM when available or TCG otherwise. Never run untrusted changes in this privileged build. Arch packages track rolling repositories, so separate builds need not have identical digests.

To repeat A01 on Ubuntu 24.04 with qemu-system-x86, ovmf and Python 3 installed, extract the ISO and SHA256SUMS into out/ at the checkout root and run:

```sh
(cd out && sha256sum -c SHA256SUMS)
python3 tests/boot.py
```

Each boot uses fresh OVMF variables and a different virtual GPU (VirtIO and standard VGA, without accelerated 3D). The serial probe checks UEFI, UID 1000, KWin, Plasma, Dolphin and a command executed inside Konsole. The evidence includes screenshots and shutdown logs.
