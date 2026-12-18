import subprocess
import libcalamares


def pretty_name():
    return "Install Myasec OS on the confirmed blank virtual disk"


def run():
    try:
        subprocess.run(["/usr/bin/bash", "/usr/local/lib/myasec/deploy", "prepare"], check=True)
        libcalamares.globalstorage.insert("rootMountPoint", "/run/myasec/target")
    except subprocess.CalledProcessError:
        return ("Installation stopped", "Check /var/log/myasec-install.log in the live session.")
    return None
