"""Offline diagnostic for a fresh Myasec live session or installed VM."""
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

from catalog import load, resolve

home = Path(__file__).resolve().parent


def run(*args):
    print("Checking", *args, flush=True)
    check = subprocess.run(args, timeout=45, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    output = check.stdout
    if check.returncode:
        print(output[-800:], flush=True)
        check.check_returncode()
    print(output.strip().split("\n")[0][:160], flush=True)
    return output.strip()


def check():
    if os.getuid() == 0 or set(run("id", "-Gn").split()) & {"docker", "wireshark", "libvirt"}:
        raise RuntimeError("Unexpected privileges")
    for unit in ["sshd.service", "sshd.socket", "docker.service", "docker.socket",
                 "containerd.service", "named.service", "libvirtd.service"]:
        enabled = subprocess.run(["systemctl", "is-enabled", unit], capture_output=True, text=True)
        if (enabled.stdout.strip() in {"enabled", "enabled-runtime"}
                or subprocess.run(["systemctl", "is-active", "--quiet", unit]).returncode == 0):
            raise RuntimeError(f"Unexpected active or enabled unit: {unit}")
    base = load(home / "toolbox.json")["base"]
    packages = resolve(base, base)
    run("pacman", "-Q", *packages)
    with TemporaryDirectory() as tmp:
        os.environ.update(HOME=tmp, AZURE_CONFIG_DIR=tmp + "/azure", CLOUDSDK_CONFIG=tmp + "/google",
                          AWS_EC2_METADATA_DISABLED="true", AZURE_CORE_COLLECT_TELEMETRY="no",
                          CLOUDSDK_CORE_DISABLE_USAGE_REPORTING="true", CHECKPOINT_DISABLE="1",
                          CLOUDSDK_COMPONENT_MANAGER_DISABLE_UPDATE_CHECK="true")
        frames = run("tshark", "-n", "-r", str(home / "example.pcap"), "-T", "fields",
                     "-e", "arp.dst.proto_ipv4")
        if frames.splitlines()[-3:] != ["192.0.2.2", "192.0.2.3", "192.0.2.4"]:
            raise RuntimeError("Unexpected ARP packets")
        for cmd in ("yara --version", "git --version", "docker --version", "docker compose version",
                    "kubectl version --client", "helm version --short", "ansible --version",
                    "tofu version", "shellcheck --version", "rclone version", "aws --version",
                    "az version", "gcloud version"):
            run(*cmd.split())
    print(f"Verified {len(packages)} offline packages as uid {os.getuid()}", flush=True)


if __name__ == "__main__":
    check()
