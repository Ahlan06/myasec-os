# Acceptance matrix

GitHub Actions runs A01, the software-rendered desktop checks, A03, A08, the update and free-space checks, and the isolated portion of A09. A08 requires the native Btrfs layout installed by A03. Accelerated 3D and other scenarios remain pending. Record the Git revision, ISO SHA-256, firmware, hypervisor or hardware, RAM, CPU, graphics, network state, locale, observed result and evidence for each run. Mark pass, fail or blocked. Use disposable disks and synthetic data.

| ID | Setup and action | Pass condition |
| --- | --- | --- |
| A01 | QEMU/KVM x86-64, UEFI, Secure Boot off, 2 vCPU, 4 GiB, no NIC or target disk. Boot from ISO twice using defaults. Run uname -m and poweroff in the live console. | Both boots reach an interactive shell without network prompts, report x86_64 and shut down cleanly |
| A02 | Boot Plasma with and without 3D acceleration | Desktop, keyboard, terminal and safe graphics work |
| A03 | Install offline onto a blank 40 GiB virtual disk. Detach ISO and reboot | User reaches Plasma, sudo works, live account absent, core tools available |
| A04 | Cancel at final confirmation on a disk with test data | Partition table and test data checksums unchanged |
| A05 | Install alongside a disposable Windows UEFI installation, then repeat with a locked volume | Both systems boot in the first case. Unsafe resize is blocked in the second |
| A06 | Install with LUKS and test wrong and correct passphrases | Wrong phrase denies access. Correct phrase unlocks the target and boots |
| A07 | Select overlapping profiles offline, reconnect and interrupt download | Base remains usable. Retry completes without duplicates |
| A08 | Update, create a personal file, then restore from rescue media | Previous kernel and modules boot together. Personal file survives |
| A09 | Inspect listeners, firewall and outbound traffic on an isolated VM. Test AppArmor on the installed system | Detect both temporary loopback ports. Reject SSH, unexpected listeners and unrequested heavy services. AppArmor must enforce profiles and block a probe. Traffic observation is partial |
| A10 | Repeat standard install in French and English | No terminal needed, correct keyboard and locale persist |
| A11 | Verify release signature and digest, then change a copy of the image | Authentic artifact passes, altered copy fails |

## Myasec Welcome

Run `python3 tests/test_welcome.py` for journal validation, 0.5 draft migration, mode isolation, regional settings and Wi-Fi parsing. With PySide6, run `python3 tests/ui/welcome.py` for both routes, English and French, compact live preview and standard installed windows. Inspect the images in `out/welcome`. Run `python3 tests/ui/welcome_backend.py` for isolated live, defer, error, retry and Toolbox settings checks. The simulated theme failure is expected.

A03 installs once and removes the ISO. All sign-ins use an offline VM.

1. Boot a temporary disk overlay. Finish Express in French with the Developer profile. Verify the Toolbox selection, minimal completion marker and absence of a user time zone override. Discard the overlay on shutdown. The reported duration includes screenshot delays.
2. Boot the original disk. Choose Custom in French. Select AZERTY and inspect the physical QWERTY key sequence in the sample field. Reduce motion, choose Europe/Paris and French formats, continue offline, review the hardware and select DevOps and Cloud. Exit without confirming. Check that the draft exists and Toolbox is untouched.
3. Reboot and check that Welcome resumes at Profiles. Choose Azur, leave local history off, review and apply. Verify the saved selection in Toolbox and the minimal completion marker.
4. Reboot again. Verify the shell language and time zone, keyboard layout, formats, motion and theme settings. Welcome must stay closed.

Inspect `desktop-setup-*.ppm` and `installation.txt` in the evidence. Both live boots check that the Welcome launcher exists and its autostart entry is absent.

## 0.6.1 · Update and free-space checks

Use the alpha workflow's Arch container and test CD. The preparation step also needs the ISO package manifest mounted read-only at `/iso-packages`. The shipped image and its mirror list remain unchanged. The VM has no network interface.

After A08 the same disposable installation receives the signed `linux` package from 14 December 2026 in the [Arch Linux Archive](https://archive.archlinux.org/repos/2026/12/14/core/os/x86_64/). The older package and its detached signature have pinned SHA-256 digests. Refresh them together when the baseline is no longer compatible with current Arch. The full current core and extra databases, packages differing from the ISO manifest, kernel and a small removable utility live on the read-only CD. Pacman requires trusted package signatures. Missing dependencies fail the test and must never be skipped.

The guest reserves extents on its separate home subvolume, requires 512 MiB to less than 2 GiB free, then runs a full `pacman -Syu`. The Recovery hook must reject the transaction with English and French guidance. Check the installed package list, boot hashes, snapshot list and lock, release the allocation and retry. Require a newer kernel package, no pending upgrades, and a read-only point preceding both the upgrade and the removal of the temporary utility. Reboot without either CD and verify the actual kernel image, modules and personal file. Only selected evidence is exported to `updates.txt`.

Run `python3 tests/test_updates.py` for the non-privileged tests. Never execute the embedded guest shell code on a host. This tests low space, not disk exhaustion or an interruption during a write.

## Desktop acceptance

The first live boot switches through Azur, Aurore and Éclipse. Check the theme IDs in the serial log and inspect the three desktop captures plus both GTK selector variants in alpha-evidence. The test queries the effective GTK 3 and GTK 4 settings and verifies the configured Kvantum style. Inspect Dolphin over Konsole for sidebar readability. Verify that a single top panel and a centered dock remain available, the wallpaper follows the selection and no missing widget is visible. The second boot checks the standard VGA fallback. The disk-only test exercises a newly installed user. Memory observations in the serial log are diagnostics, not comparative benchmarks.

## A09 · Isolated network checks

Run `python3 tests/test_network.py` for the non-privileged checks. After A03, the VM runner boots an installed disk overlay with one restricted QEMU user network, no host or Internet routing and no port forwards. A03 and A08 still have no NIC. The overlay is discarded before A08.

The guest must acquire its virtual DHCP lease. After login and 15 idle seconds, check UFW's default incoming deny policy, inactive and disabled SSH and heavy services, and TCP/UDP listeners. Allow loopback except SSH and non-loopback UDP DHCP client ports 68 and 546 only.

The guest binds temporary TCP and UDP sockets on `127.0.0.1` with ports assigned by the kernel. A single `ss -H -lntu` sample must contain both exact endpoints. Both sockets close after sampling. Empty, incomplete or duplicate control results fail A09. The report excludes the controls from service counts. An empty service count is valid only after both controls pass.

The runner requires an observed DHCP request as a positive control. It counts outbound frames from boot to shutdown, without contacting any external service. A temporary capture of up to 58 bytes per frame is outside the artifact directory and removed even on failure. Only aggregated counts go to `alpha-evidence/network.txt`. Traffic counts do not identify telemetry, inspect contents or prove how services behave with Internet access.

**Performance.** `tests/performance.py` boots the installed disk three times in a discarded overlay. It times the login prompt and the desktop from the host, then reads memory, processor, disk and the largest processes one minute after the desktop. A missing or impossible figure fails the run. A slow one does not: runners differ. Results go to `performance.txt` and `performance.json`, and are published in [the 0.7 report](../docs/vm-0.7.en.md).

**Fallback kernel.** `tests/fallback.py` checks that GRUB boots `linux` by default, selects its own `linux-lts` entry with `grub-reboot`, then boots the disk without the ISO. Plasma, the firewall and AppArmor must be active on that kernel. A08 then requires the default kernel again. The releases go to `fallback.txt`. Choosing the entry by hand in the menu is not tested.

**AppArmor.** During A03, on the installed system, `tests/security.py` requires the security module, its service and at least one enforced profile. It fails if the kernel logged a denial during the setup, the desktop session and the offline tools. Three refusals of the upstream `fusermount3` profile are accepted: `dac_override` and `setuid`, withheld on purpose, and the private copy of `/` used to clean up after a crash. A FUSE mount left by a crashed program may therefore need `fusermount3 -u`. No permission is added, and the test requires the document portal to unmount and mount again under that profile. A copy of `cat` then gets a temporary profile and must lose access to a file that its permissions still allow. The result goes to `apparmor.txt`. The profiles come from the Arch package. TShark's is widened to capture files, otherwise it refuses the Toolbox sample and the user's own captures. No Myasec application is confined by a profile of its own.

## Control Center and login

The live test attaches a virtual HDA sound device with no host audio and sends Meta+Shift+C via QMP on Azur and Éclipse. It checks the screen change, uses the emulated tablet to raise the output volume and enable Focus, checks WirePlumber and Plasma notification settings, and captures a KRunner search. Inspect the two control panels, the active controls, the search and the login images in the evidence archive. The installation test logs in to SDDM using the disposable account. These tests run without network adapters. Physical radios and real display backlights require hardware validation.

## Toolbox and hybrid profiles

Run `python3 tests/test_toolbox.py` for the package allowlist and overlapping profile tests. The ISO build resolves the desktop, base and all optional packages together. Each offline boot checks every base package, verifies three synthetic ARP requests through TShark and exercises local version commands for DevOps and all three cloud clients without credentials. A03 repeats the diagnostics as the installed account after removing the ISO. Docker, SSH and other server units must be inactive and disabled. Inspect the Toolbox, profiles and Wireshark captures in alpha-evidence.

The separate [profile workflow](../.github/workflows/profiles.yml) installs all seven profiles through the shipped helper in an ephemeral Arch container, then submits overlapping profiles again. This checks package transactions independently from the offline VM. A07 still requires interruption, reconnection and retry testing in an installed VM. No provider API calls or physical radio, SSD or VirtualBox tests are implied.

## Virtual machine compatibility

The [compatibility workflow](../.github/workflows/compatibility.yml) boots an ISO that already passed on main in four QEMU configurations and two VirtualBox ones. Run it by hand, with a run number to test another image. It checks the image checksum, the desktop, UEFI, the display and network drivers, the 48 GiB disk, the offline tools and the shutdown. VirtualBox comes from Oracle's signed repository, and its key is checked by fingerprint. Virtual drivers prove nothing about physical hardware or other hypervisors.

## Myasec Tour

Run `python3 tests/ui/tour.py --playback` with PySide6 for an offscreen check in two languages, light and dark palettes and two window sizes. This test substitutes a preview backend. Inspect the eight images in out/tour.

The live QEMU test opens Myasec Tour on Éclipse, sends Ctrl+L, navigates through the chapters, previews Azur with the 2 key and closes with Escape. It compares successive display captures and checks that the actual Plasma theme remains Éclipse. Inspect the tour, tour-fr, tour-themes, tour-shortcuts and tour-tools captures, plus the installer progress screen, in alpha-evidence. A03 checks that the launcher and QML are present after a disk-only boot.

## Toolbox window

The first live boot requires the web channel to initialize for both the main view and the profiles view. The VM switches the language, selects the cloud category and searches for Wireshark across categories. Compare the toolbox, toolbox-fr, toolbox-cloud, toolbox-search and profiles screenshots. Check the real Plasma bar height, the sidebar and the integrated traffic lights. The web preview in alpha-evidence has no native channel. The standalone preview and installed app share the same icons, stylesheet and catalog.

## A08 · Kernel rollback

Run `python3 tests/test_recovery.py` for the non-privileged checks. To run A03 and A08 locally, use a disposable Linux runner with the same ISO, QEMU, OVMF and Docker setup as the [alpha workflow](../.github/workflows/alpha.yml). Run its **Prepare signed Arch kernels and update repositories** step before `python3 tests/install.py`. The preparation container downloads the official Arch package, checks its SHA-256 and signature, then creates `build/a08/kernel.iso` outside the ISO and artifact directories. The guest has no network interface.

1. Boot the installed disk with the test CD attached. Require the [native layout](../docs/recovery.md) and record the original running kernel, modules index, boot files and Pacman version on the separate home volume. Verify the CD contents and package signature again inside the VM.
2. In Recovery, press Ctrl+N, cancel the KDE authorization prompt and verify that no point exists. Retry and authorize with the temporary VM account. Require one read-only manual point before installing the local test package. Upgrade it and install the signed linux-lts package again in one Pacman transaction. Verify the automatic read-only point predates both changes.
3. **Only inside the disposable VM**, copy the LTS kernel and initramfs over the normal boot paths. Detach the CD, boot from disk and check the running release and module owner. This exercises a kernel change while keeping GRUB and the EFI partition intact.
4. Cancel once in the live Recovery app, then restore the automatic point. Boot again without the ISO. Check the original release, boot hashes, modules, Pacman state, personal file and preserved LTS root. Compare the three releases in `alpha-evidence/recovery.txt`.

A temporary KWin script reads the active process ID before each polkit interaction. The test stops unless the KDE authentication agent has focus. QEMU sends the password using the installed French keyboard layout. Failure screenshots are suppressed during authentication, including on error. The KDE agent ends a cancelled request without saying so: pkexec then exits with 127 and `Not authorized`, not 126. `python3 tests/ui/recovery.py` replays both answers without privileges. Never run the guest shell fragments on a host. The [separate update test](#061--update-and-free-space-checks) upgrades the linux package itself.
