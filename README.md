# Myasec OS

An Arch Linux distribution for cybersecurity, DevOps and cloud computing. Built for students and professionals who want a ready-to-use KDE desktop in a VM or on an SSD.

**Planning stage.** No bootable image is available yet. The first milestone is an x86-64 live ISO that boots offline in a UEFI virtual machine.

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

The documents describe planned behavior. Development uses English. Users will be able to choose English or French.

Original Myasec code is licensed under [GPL-3.0-only](LICENSE). Third-party software and assets retain their own licenses.
