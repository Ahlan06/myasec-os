[Français](logiciels-0.4.md) · **English**

# Myasec OS 0.4 Alpha: using the software

In KDE, press **Alt + Space**, type **Myasec Toolbox** and press Enter. The app runs in English or French, following the session language. This alpha starts in English by default. The desktop, dock, control center and three themes stay available.

## Find a tool

The 22 shortcuts are spread across **Cybersecurity**, **DevOps**, **Cloud** and **Workspace**. The two buttons next to the search field switch between list and icons. Click a tool's star to find it in **Favorites**.

| Toolbox shortcut | Action |
| --- | --- |
| Ctrl + F | Search all tools, or filter the package and profile list |
| Ctrl + 1 to 4 | Change category |
| Ctrl + B | Show or hide the sidebar |
| Ctrl + L | Change Toolbox's language |
| Escape | Clear the search |

The HTML demo version is in the **alpha-evidence** artifact of GitHub Actions. It works without a network. There, launchers show a description and profiles are preview only. To start software or install a profile, open Toolbox in Myasec OS.

## Try the base without a network

In **Cybersecurity**, click **Open** next to **Wireshark**. You will see three synthetic ARP requests to 192.0.2.2, 192.0.2.3 and 192.0.2.4. No real capture or extra permission is needed. **KeePassXC** opens the password manager. In **DevOps**, **Docker**, **Kubernetes** and **OpenTofu** show their local versions in Konsole. In **Cloud**, the **AWS CLI**, **Azure CLI** and **Google Cloud** buttons do the same without signing in to an account.

The **Included packages** entry shows the 71 packages selected for the base. They stay installed after you remove the ISO. The count includes tools already part of the desktop, such as Kate and Konsole. Libraries and other dependencies are counted separately in the full manifest.

| Area | Software in the base |
| --- | --- |
| Network and file analysis | Wireshark, TShark, tcpdump, traceroute, MTR, net-tools, BIND, HTTPie, Bandit, ExifTool, Binwalk, YARA |
| Protection and access | KeePassXC, GnuPG, OpenSSL, Lynis, UFW, WireGuard, OpenVPN, OpenSSH, Remmina |
| Containers and infrastructure | Docker, Compose, Buildx, LazyDocker, Dive, kubectl, Helm, Kustomize, kubectx and kubens, OpenTofu, Ansible Core |
| Delivery and monitoring | Git, Git LFS, GitHub CLI, GLab, LazyGit, pre-commit, Make, btop, htop, iotop, ncdu |
| Cloud | AWS CLI v2, Azure CLI, Google Cloud CLI, rclone, s3cmd, MinIO Client |
| DevSecOps | Gitleaks, SOPS, age, ShellCheck |
| Development and terminal | Kate, Neovim, Python, pipx, uv, Bash, Zsh, SQLite, Konsole, Fastfetch, tmux, eza, bat, fzf, ripgrep, zoxide, jq, yq |

Remote cloud commands need a network and your own authorizations. The image contains no account. Docker and the SSH server are stopped. The account joins neither the docker group nor the wireshark group. On a system installed with 0.6, UFW is active and refuses incoming connections. This policy is only checked on the installed system, not in the live session.

## Add profiles after installation

1. [Install on the new virtual disk](installation-vm.en.md), eject the ISO and check that it boots offline. Take a VM snapshot before any update. Since 0.6, [Recovery](recovery.en.md) also creates a point before packages are upgraded.
2. To download extras, connect the installed VM to the Internet in NAT mode. In **Profiles**, tick the sets you want. You can keep the selection on this account and come back later. In live mode, the preview is temporary and profile installation is disabled.
3. Check the download and installed size estimates. They cover the missing direct packages at the versions of the build. Dependencies and the system update can increase these figures.
4. Click **Review in Konsole**. Type your administrator password in Konsole. Read the whole Pacman transaction before confirming. It includes the system update. If it fails, check the network, clock and free space before trying again. Do not turn off signature verification.
5. Return to Toolbox after the transaction. The app reads the installed packages again. Restart after a kernel update.

| Profile | Extras offered |
| --- | --- |
| Cybersecurity | Sleuth Kit, ClamAV |
| Blue Team | GUFW, ClamAV, audit, Tailscale |
| DevOps | Ansible collections, ansible-lint, TFLint, K9s, Podman, Buildah, Minikube, Kind, Glances |
| Cloud Engineer | eksctl, GKE authentication plugin, doctl, Scaleway CLI, OpenStack CLI, K9s |
| DevSecOps | Trivy, Syft, Cosign, OpenBao, TFLint |
| Development | Go, Node.js, npm, GCC, DBeaver, PostgreSQL and MariaDB clients, Kitty, Starship, Yazi, tldr |
| Home Lab | QEMU, virt-manager, libvirt |

The seven profiles list 37 distinct packages. A package already installed as a dependency, or present in several profiles, is not downloaded twice. ClamAV and Trivy's vulnerability scans need databases that you download and keep up to date. Accelerating guest machines inside a VM depends on nested virtualization.

## Gaps with the V1 target

The [V1 catalog](../profiles/catalog.md) remains the target. Bruno, CyberChef, Semgrep, ImHex, Checkov, Hadolint and VSCodium are missing from the official repositories checked for this build. Packaging them and verifying where they come from remain to be done. No third-party install script is run. The other catalog options not listed in the tables are postponed. Choosing profiles in Calamares, resuming downloads automatically and the Store are not part of this alpha.

The [manifest](../packages/toolbox.json) defines the selection. The GitHub Actions test artifacts give the versions actually installed, archive sizes, installed sizes, declared licenses, sources and checksums of the direct packages.
