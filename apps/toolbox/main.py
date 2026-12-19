"""Myasec Toolbox. No package writes or network requests on startup."""
from pathlib import Path
import json
import subprocess
import sys
from PySide6.QtCore import QObject, QLocale, QSettings, Slot, QUrl
from PySide6.QtGui import QGuiApplication, QIcon
from PySide6.QtQml import QQmlApplicationEngine

from catalog import load, resolve

home = Path(__file__).resolve().parent
live = Path("/run/archiso").exists()
terminal = ["konsole", "--separate", "--hold", "-e"]
actions = {
    "tour": [sys.executable, str(home.parent / "tour/main.py")],
    "Wireshark": ["wireshark", "-r", str(home / "example.pcap")],
    "KeePassXC": ["keepassxc"],
    "Remmina": ["remmina"],
    "Docker": terminal + ["docker", "compose", "version"],
    "Kubernetes": terminal + ["kubectl", "version", "--client"],
    "OpenTofu": terminal + ["tofu", "version"],
    "AWS CLI": terminal + ["aws", "--version"],
    "Azure CLI": terminal + ["az", "version"],
    "Google Cloud": terminal + ["gcloud", "version"],
    "btop": ["konsole", "--separate", "-e", "btop"],
    "Kate": ["kate"],
    "Konsole": ["konsole", "--separate"],
}


class Toolbox(QObject):
    def __init__(self):
        super().__init__()
        self.data = load(home / "toolbox.json")
        self.sizes = json.loads((home / "sizes.json").read_text())
        self.settings = QSettings("Myasec", "Toolbox")
        self.choices = set(self.settings.value("choices", "").split()) & self.data["profiles"].keys()
        self.installed = set()

    @Slot(str)
    def launch(self, name):
        subprocess.Popen(actions[name])

    @Slot(result="QVariantMap")
    def refresh(self):
        self.installed = set(subprocess.check_output(["pacman", "-Qq"], text=True).splitlines())
        return self.state()

    @Slot(str, result="QVariantMap")
    def toggle(self, key):
        if key in self.data["profiles"]:
            self.choices.symmetric_difference_update([key])
            self.settings.setValue("choices", " ".join(sorted(self.choices)))
        return self.state()

    def state(self):
        selected = self.choices
        packages = self.data["profiles"]
        pending = set(resolve(packages, selected)) - self.installed if selected else set()
        return dict(selected=sorted(selected), missing=sorted(pending),
                    complete=[k for k, v in packages.items() if set(v) <= self.installed],
                    sizes=[round(sum(self.sizes[p][i] for p in pending) / 1048576, 1)
                           for i in range(2)])

    @Slot()
    def install(self):
        if self.choices and not live and self.refresh()["missing"]:
            subprocess.Popen(terminal + ["/usr/bin/sudo", "/usr/bin/python", "-I",
                                         str(home / "install.py"), *sorted(self.choices)])


def main():
    app = QGuiApplication(sys.argv)
    app.setDesktopFileName("myasec-toolbox")
    app.setWindowIcon(QIcon.fromTheme("myasec"))
    backend = Toolbox()
    engine = QQmlApplicationEngine()
    engine.setInitialProperties(dict(backend=backend, live=live, groups=backend.data,
                                     dark=app.palette().window().color().lightnessF() < 0.5,
                                     page=2 if "--profiles" in sys.argv else 0,
                                     french=QLocale.system().language() == QLocale.Language.French))
    engine.load(QUrl.fromLocalFile(str(home / "Main.qml")))
    if not engine.rootObjects():
        return 1
    return app.exec()


if __name__ == "__main__":
    sys.exit(main())
