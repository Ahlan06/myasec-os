"""Invoked through sudo from Konsole. Read only the system catalog in isolated Python."""
import os
from pathlib import Path
import subprocess
import sys

home = Path(__file__).resolve().parent
sys.path.insert(0, str(home))
from catalog import load, resolve

if os.geteuid() != 0 or Path("/run/archiso").exists():
    sys.exit("Install profiles on the installed system only. / Installation sur disque requise.")
try:
    packages = resolve(load(home / "toolbox.json")["profiles"], sys.argv[1:])
except ValueError as error:
    sys.exit(str(error))
os.chdir("/")
os.environ["PATH"] = "/usr/bin"
if not Path("/etc/pacman.d/gnupg/trustdb.gpg").is_file():
    subprocess.run(["/usr/bin/pacman-key", "--init"], check=True)
    subprocess.run(["/usr/bin/pacman-key", "--populate", "archlinux"], check=True)
# Pacman presents the transaction, size changes and final confirmation on the TTY.
os.execv("/usr/bin/pacman", ["pacman", "-Syu", "--needed", *packages])
