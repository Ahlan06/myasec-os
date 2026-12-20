# Software catalog

For **0.5.1 Alpha**, see the [shipped package sets](../packages/toolbox.json) and [French guide with gaps and installation steps](../docs/logiciels-0.4.md). The seven profiles extend the offline base from the installed desktop. They do not change the live image.

This is the V1 selection, not a Pacman package list. "Included" means available offline in the target release. Remote operations still require connectivity and credentials. Optional tools are selected explicitly. Resolve upstream names, package sources, versions, architecture, size and redistribution rights before building. If packaging is blocked, document the gap instead of silently substituting software.

| Profile | Included | Optional |
| --- | --- | --- |
| Network analysis | Wireshark, TShark, tcpdump, traceroute, MTR, net-tools, BIND utilities | Zeek, Suricata |
| Application security | Bruno, HTTPie, CyberChef, Semgrep, Bandit | OWASP Dependency-Check, Threat Dragon |
| Forensics | ExifTool, Binwalk, YARA, ImHex | Autopsy, Volatility 3, Sleuth Kit, Ghidra, ClamAV |
| Blue Team | KeePassXC, GnuPG, OpenSSL, Lynis, UFW, GUFW | Wazuh Agent, VeraCrypt, auditd |
| Remote access | WireGuard, OpenVPN, OpenSSH client, Remmina | Tailscale, ZeroTier, Tor Browser |
| Containers | Docker, Compose, LazyDocker, Dive | Podman, Portainer, Buildah |
| Kubernetes | kubectl, Helm, K9s, Kustomize, kubectx, kubens | Minikube, Kind, K3d, OpenLens |
| Infrastructure | OpenTofu, Ansible, TFLint, ansible-lint | Terraform, Packer, Pulumi, Vagrant |
| Delivery | Git, Git LFS, GitHub CLI, GitLab CLI, LazyGit, pre-commit, Make | Jenkins, GitLab Runner, Argo CD CLI, Flux CLI, act |
| Observability | btop, htop, iotop, Glances, ncdu | Prometheus, Grafana, Loki, OpenTelemetry Collector, Netdata, Elasticsearch, Kibana |
| AWS | AWS CLI v2 | SAM CLI, CDK, Session Manager Plugin, LocalStack, eksctl |
| Azure | Azure CLI | Azure PowerShell, Bicep, Functions Core Tools, AzCopy |
| Google Cloud | Google Cloud CLI | Firebase CLI, emulators, GKE auth plugin |
| Multicloud | rclone, s3cmd, MinIO Client | OpenStack, DigitalOcean, Scaleway and OVHcloud clients, Cloudflare Wrangler |
| DevSecOps | Trivy, Gitleaks, Checkov, Syft, Cosign, SOPS, age, Hadolint, ShellCheck | Grype, OpenBao, Falco, OPA |
| Editors | VSCodium, Neovim, Kate | Visual Studio Code, JetBrains Toolbox, IntelliJ IDEA, PyCharm, Zed |
| Languages | Python, pipx, uv, Bash, Zsh, Go, Node.js, npm, C and C++ toolchains | Rust, Cargo, OpenJDK, PowerShell, PHP, Ruby, .NET SDK |
| Data | DBeaver Community, SQLite, PostgreSQL and MariaDB clients | MongoDB Compass, Redis Insight, local servers |
| Terminal | Konsole, Kitty, Zsh, Starship, Fastfetch, tmux, eza, bat, fzf, ripgrep, zoxide, Yazi, jq, yq, tldr, btop | — |
| Home Lab | QEMU/KVM, virt-manager, libvirt, appropriate guest utilities | VirtualBox, VMware Workstation, GNS3, external EVE-NG lab |

## Installer choices

Offer Cybersecurity, Blue Team, DevOps, Cloud Engineer, DevSecOps, Developer and Home Lab. Allow combinations. Minimal keeps the desktop, terminal and system essentials. Full selects all compatible profiles after showing disk, network and licensing requirements. Do not enable conflicting services or accept third-party terms on behalf of users. Keep restricted products outside the open-source image.

Record package size and installed size separately. For offline scanners, display the database date or explain when an initial download is needed.
