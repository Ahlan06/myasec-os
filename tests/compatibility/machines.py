"""0.7 Beta. The same few operations on QEMU and VirtualBox: start, read the console, take a picture, stop."""
import json
from pathlib import Path
import shutil
import socket
import subprocess
import time

FIRMWARE = Path("/usr/share/OVMF")
GIB = 1024**3
DISK = 48

# Only what an owner can choose in a hypervisor. Names describe the virtual hardware, not a product.
QEMU = {
    "q35-virtio-minimum": dict(machine="q35", cpus=2, memory=4096, display=["-device", "virtio-vga,xres=1280,yres=720"],
                               disk=["-device", "virtio-blk-pci,drive=disk"], network="virtio-net-pci"),
    "q35-vga-sata": dict(machine="q35", cpus=4, memory=8192, display=["-vga", "std"],
                         disk=["-device", "ide-hd,drive=disk,bus=ide.0"], network="e1000e"),
    # QEMU's imitation of VMware SVGA gives no picture with the current vmwgfx driver. VirtualBox covers that driver.
    "q35-vga-nvme": dict(machine="q35", cpus=2, memory=4096, display=["-vga", "std"],
                                 disk=["-device", "nvme,drive=disk,serial=myasec"], network="vmxnet3"),
    "i440fx-vga-ide": dict(machine="pc", cpus=2, memory=4096, display=["-vga", "std"],
                           disk=["-device", "ide-hd,drive=disk,bus=ide.0"], network="e1000"),
}
VIRTUALBOX = {
    "virtualbox-vmsvga-sata": dict(controller="vmsvga", chipset="piix3", cpus=2, memory=4096),
    "virtualbox-vboxsvga-sata": dict(controller="vboxsvga", chipset="ich9", cpus=2, memory=4096),
}


class Machine:
    def __init__(self, tmp, iso, name):
        self.tmp, self.iso, self.name = tmp, iso, name
        self.console = str(tmp / "console")
        self.serial = socket.socket(socket.AF_UNIX)
        self.log = b""

    def connect(self):
        for _ in range(300):
            if not self.running():
                raise RuntimeError("The virtual machine stopped at startup")
            try:
                self.serial.connect(self.console)
                self.serial.settimeout(1)
                return
            except OSError:
                time.sleep(.1)
        raise TimeoutError("No serial console")

    def send(self, text):
        self.serial.sendall(text.encode())

    def wait(self, marker, seconds):
        start, end = len(self.log), time.monotonic() + seconds
        while time.monotonic() < end:
            try:
                chunk = self.serial.recv(65536)
            except socket.timeout:
                if not self.running():
                    break
                continue
            if not chunk:
                break
            self.log += chunk
            if marker.encode() in self.log[start:]:
                return self.log[start:]
        raise TimeoutError(marker)

    def finish(self, seconds=200):
        """Wait for the power off. Name the last line shown before each long silence."""
        end, last, self.silences = time.monotonic() + seconds, time.monotonic(), []
        while self.running() and time.monotonic() < end:
            try:
                chunk = self.serial.recv(65536)
            except OSError:
                chunk = b""
            if chunk:
                quiet = time.monotonic() - last
                if quiet > 5:
                    lines = [line for line in self.log.decode(errors="replace").splitlines() if line.strip()]
                    self.silences.append([round(quiet, 1), lines[-1].strip()[-120:]])
                last = time.monotonic()
                self.log += chunk
            else:
                time.sleep(.2)
        return not self.running()


class Qemu(Machine):
    def start(self):
        settings = QEMU[self.name]
        self.monitor = str(self.tmp / "monitor")
        disk = self.tmp / "disk"
        with disk.open("xb") as file:
            file.truncate(DISK * GIB)
        nvram = shutil.copy(FIRMWARE / "OVMF_VARS_4M.fd", self.tmp / "nvram")
        self.process = subprocess.Popen([
            "qemu-system-x86_64", "-machine", settings["machine"], "-accel", "kvm", "-cpu", "host",
            "-smp", str(settings["cpus"]), "-m", str(settings["memory"]), "-display", "none", *settings["display"],
            "-drive", f"if=pflash,format=raw,readonly=on,file={FIRMWARE}/OVMF_CODE_4M.fd",
            "-drive", f"if=pflash,format=raw,file={nvram}",
            "-drive", f"if=none,id=disk,format=raw,file={disk}", *settings["disk"],
            "-netdev", "user,id=net,restrict=on", "-device", f"{settings['network']},netdev=net",
            "-serial", f"unix:{self.console},server=on,wait=off", "-qmp", f"unix:{self.monitor},server=on,wait=off",
            "-cdrom", str(self.iso), "-boot", "order=d", "-no-reboot"])
        self.connect()
        # The card is there for its driver. A cable without Internet makes "az version" wait for minutes.
        self.ask("set_link", name="net", up=False)

    def running(self):
        return self.process.poll() is None

    def ask(self, command, **arguments):
        with socket.socket(socket.AF_UNIX) as link:
            link.settimeout(20)
            link.connect(self.monitor)
            with link.makefile("rb") as answers:
                answers.readline()
                for request in ({"execute": "qmp_capabilities"},
                                {"execute": command, "arguments": arguments}):
                    link.sendall(json.dumps(request).encode() + b"\n")
                    answer = json.loads(answers.readline())
                    while "event" in answer:
                        answer = json.loads(answers.readline())
                    if "error" in answer:
                        raise RuntimeError(answer["error"])

    def picture(self, path):
        self.ask("screendump", filename=str(path.resolve()), format="png")

    def stop(self):
        if self.running():
            self.process.kill()
        self.process.wait()

    @staticmethod
    def product():
        return subprocess.check_output(["qemu-system-x86_64", "--version"], text=True).splitlines()[0]


def manage(*args):
    return subprocess.run(["VBoxManage", *map(str, args)], check=True, text=True, stdout=subprocess.PIPE).stdout.strip()


class VirtualBox(Machine):
    def start(self):
        settings = VIRTUALBOX[self.name]
        name, disk = self.name, self.tmp / "disk.vdi"
        manage("createvm", "--name", name, "--ostype", "ArchLinux_64", "--basefolder", self.tmp, "--register")
        manage("modifyvm", name, "--firmware", "efi", "--memory", settings["memory"], "--cpus", settings["cpus"],
               "--chipset", settings["chipset"], "--graphicscontroller", settings["controller"], "--vram", 128,
               "--accelerate-3d", "off", "--nic1", "none", "--audio-driver", "none", "--usb-ohci", "on", "--mouse", "usbtablet",
               "--boot1", "dvd", "--boot2", "disk", "--uart1", "0x3F8", "4", "--uart-mode1", "server", self.console)
        manage("createmedium", "disk", "--filename", disk, "--size", DISK * 1024)
        manage("storagectl", name, "--name", "SATA", "--add", "sata", "--controller", "IntelAhci", "--portcount", 2)
        manage("storageattach", name, "--storagectl", "SATA", "--port", 0, "--device", 0, "--type", "hdd", "--medium", disk)
        manage("storageattach", name, "--storagectl", "SATA", "--port", 1, "--device", 0, "--type", "dvddrive",
               "--medium", self.iso.resolve())
        manage("startvm", name, "--type", "headless")
        self.connect()

    def running(self):
        for _ in range(20):
            try:
                state = manage("showvminfo", self.name, "--machinereadable")
                break
            except subprocess.CalledProcessError:
                # The machine cannot be read while VirtualBox closes it.
                time.sleep(1)
        else:
            raise RuntimeError("VirtualBox no longer answers")
        return any(f'VMState="{word}"' in state for word in ("running", "starting", "stopping"))

    def picture(self, path):
        manage("controlvm", self.name, "screenshotpng", path.resolve())

    def stop(self):
        if self.running():
            manage("controlvm", self.name, "poweroff")
            time.sleep(3)
        log = self.tmp / self.name / "Logs/VBox.log"
        if log.is_file():
            shutil.copy(log, Path("out") / f"{self.name}-hypervisor.log")

    @staticmethod
    def product():
        return "VirtualBox " + manage("--version")


def machine(tmp, iso, name):
    if name in QEMU:
        return Qemu(tmp, iso, name)
    return VirtualBox(tmp, iso, name)
