# Myasec OS 0.1 Alpha — live console

This experimental x86-64 image boots in UEFI mode with Secure Boot disabled. It starts a temporary root shell without a password on the display and serial console. Use an isolated VM without shared folders, networking or attached disks. No graphical desktop, persistence, disk installer or production signing is included.

## Generate and retrieve the ISO

1. Open [Actions → Myasec OS 0.1 Alpha](https://github.com/Ahlan06/myasec-os/actions/workflows/alpha.yml). Select **Run workflow** on main. Pushes to main affecting the build, workflow or VM test also trigger it.
2. Open a successful run. Download **myasec-os-0.1-alpha-x86_64** under Artifacts and extract the ZIP. GitHub may require sign-in. These are temporary CI artifacts.
3. In the extracted directory run `sha256sum -c SHA256SUMS` on Linux or `shasum -a 256 -c SHA256SUMS` on macOS. A matching digest checks integrity, not publisher identity.
4. Download **alpha-evidence** for the source revision, package manifest, builder version and both serial logs. Failed runs may have partial evidence.

## Manual test with UTM on Apple Silicon

Choose **Emulate → Linux**, architecture x86_64, Q35, UEFI enabled, Secure Boot off, 2 CPU cores and 4096 MiB RAM. Mount the extracted ISO as a removable CD/DVD. Remove any blank hard disk and network adapter before starting. Use emulation because the guest architecture differs from the host. First boot may take several minutes.

At the live shell run:

```sh
uname -m
uname -n
test -d /sys/firmware/efi && echo UEFI
poweroff
```

Expect x86_64, myasec-live and UEFI. Start again with the same ISO. No changes should survive shutdown.

## CI test

The workflow uses a disposable Ubuntu runner, privileged Arch Linux build container and QEMU software emulation. Never run untrusted changes in this privileged build. Arch packages track rolling repositories, so separate builds need not have identical digests.

To repeat A01 on Ubuntu 24.04 with qemu-system-x86, ovmf and Python 3 installed, extract the ISO and SHA256SUMS into out/ at the checkout root and run:

```sh
(cd out && sha256sum -c SHA256SUMS)
python3 tests/boot.py
```

Each boot uses fresh OVMF variables. The test sends a command after the login banner and checks the guest response before accepting QEMU exit. See [the full matrix](../tests/README.md).
