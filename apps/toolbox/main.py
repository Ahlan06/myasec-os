"""Myasec Toolbox. A self-contained web view with narrow, fixed native actions."""
import json
from pathlib import Path
import subprocess
import sys

from PySide6.QtCore import QBuffer, QByteArray, QEvent, QIODevice, QLocale, QSettings, QUrl, Signal, Slot
from PySide6.QtGui import QIcon
from PySide6.QtWidgets import QApplication, QMenuBar
from shell import AppWindow, WindowActions

from catalog import load, resolve
from frontend import render

home = Path(__file__).resolve().parent
live = Path("/run/archiso").exists()
sample = str(home / "example.pcap")
terminal = ["konsole", "--separate", "--hold", "-e"]
actions = {
    "tour": [sys.executable, str(home.parent / "tour/main.py")],
    "Wireshark": ["wireshark", "-r", sample],
    "TShark": terminal + ["tshark", "-n", "-r", sample],
    "tcpdump": terminal + ["tcpdump", "-nn", "-r", sample],
    "ExifTool": terminal + ["exiftool", sample],
    "KeePassXC": ["keepassxc"],
    "Remmina": ["remmina"],
    "Docker": terminal + ["docker", "compose", "version"],
    "Kubernetes": terminal + ["kubectl", "version", "--client"],
    "Helm": terminal + ["helm", "version", "--short"],
    "Ansible": terminal + ["ansible", "--version"],
    "Git": terminal + ["git", "--version"],
    "OpenTofu": terminal + ["tofu", "version"],
    "AWS CLI": terminal + ["aws", "--version"],
    "Azure CLI": terminal + ["az", "version"],
    "Google Cloud": terminal + ["gcloud", "version"],
    "rclone": terminal + ["rclone", "version"],
    "s3cmd": terminal + ["s3cmd", "--version"],
    "Myasec Recovery": [sys.executable, str(home.parent / "recovery/main.py")],
    "btop": ["konsole", "--separate", "-e", "btop"],
    "Kate": ["kate"],
    "Konsole": ["konsole", "--separate"],
    "Dolphin": ["dolphin"],
    "System Monitor": ["plasma-systemmonitor"],
}


# Real application icons come from the installed icon theme. Command-line tools keep a symbol.
app_icons = {
    "Wireshark": ("org.wireshark.Wireshark", "wireshark"), "KeePassXC": ("keepassxc",),
    "Remmina": ("org.remmina.Remmina",), "Kate": ("kate", "org.kde.kate"),
    "Konsole": ("utilities-terminal",), "Dolphin": ("system-file-manager", "org.kde.dolphin"),
    "System Monitor": ("utilities-system-monitor", "org.kde.plasma-systemmonitor"),
}


def theme_icons(size=64):
    """Return data URLs, so that the web view needs no file access."""
    found = {}
    for name, candidates in app_icons.items():
        icon = next((i for i in map(QIcon.fromTheme, candidates) if not i.isNull()), None)
        if icon is None:
            continue
        data = QByteArray()
        buffer = QBuffer(data)
        buffer.open(QIODevice.OpenModeFlag.WriteOnly)
        if icon.pixmap(size, size).save(buffer, "PNG"):
            found[name] = "data:image/png;base64," + bytes(data.toBase64()).decode("ascii")
    return found


class Toolbox(WindowActions):
    updated = Signal("QVariantMap")

    def __init__(self, view):
        super().__init__(view)
        self.data = load(home / "toolbox.json")
        self.sizes = json.loads((home / "sizes.json").read_text())
        self.settings = QSettings("Myasec", "Toolbox")
        self.choices = set(self.settings.value("choices", "").split()) & self.data["profiles"].keys()
        self.installed = set()
        self.loaded = False

    @Slot(bool)
    def language(self, french):
        self.view.menus(french)

    @Slot()
    def ready(self):
        self.loaded = True
        self.maximized.emit(self.view.isMaximized())
        print("Myasec Toolbox ready", flush=True)

    @Slot(str, result=bool)
    def launch(self, name):
        if name not in actions:
            return False
        try:
            subprocess.Popen(actions[name])
        except OSError:
            return False
        return True

    @Slot("QStringList")
    def saveFavorites(self, names):
        self.settings.setValue("favorites", sorted(set(names) & actions.keys()))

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


class Window(AppWindow):
    def __init__(self):
        super().__init__("Myasec Toolbox")
        self.backend = Toolbox(self)
        self.bind(toolbox=self.backend)
        self.menu = QMenuBar(self)

    def menus(self, french):
        """Fill the desktop's global menu. Never draw a menu bar over the page."""
        self.menu.clear()
        entries = (
            (("View", "Présentation"), (("side", "Toggle sidebar", "Barre latérale"),
                                        ("mode", "Switch view", "Changer de vue"),
                                        ("zoom", "Zoom", "Zoom"),
                                        ("theme", "Switch appearance", "Changer d’apparence"),
                                        ("language", "Français", "English"))),
            (("Help", "Aide"), (("tour", "Discover Myasec OS", "Découvrir Myasec OS"),)),
        )
        for titles, items in entries:
            submenu = self.menu.addMenu(titles[french])
            for command, *labels in items:
                action = submenu.addAction(labels[french])
                action.triggered.connect(
                    lambda _=False, c=command: self.page().runJavaScript(f"menuCommand('{c}')"))
        if not self.menu.isNativeMenuBar():
            self.menu.hide()

    def changeEvent(self, event):
        super().changeEvent(event)
        if hasattr(self, "backend") and self.backend.loaded:
            if event.type() == QEvent.WindowStateChange:
                self.backend.maximized.emit(self.isMaximized())
            if event.type() == QEvent.ActivationChange and self.isActiveWindow():
                self.backend.updated.emit(self.backend.refresh())

    def populate(self, profiles=False):
        dark, blur, wallpaper = self.appearance()
        french = QLocale.system().language() == QLocale.Language.French
        self.menus(french)
        config = dict(native=True, live=live, groups=self.backend.data, dark=dark, blur=blur,
                      page="profiles" if profiles else "cyber", appIcons=theme_icons(), status=self.backend.refresh(),
                      favorites=self.backend.settings.value("favorites", [], type=list) or [],
                      french=french)
        self.setHtml(render(config, wallpaper), QUrl("qrc:///myasec/"))


def main():
    app = QApplication(sys.argv)
    app.setDesktopFileName("myasec-toolbox")
    app.setWindowIcon(QIcon.fromTheme("myasec"))
    window = Window()
    window.show()
    window.populate("--profiles" in sys.argv)
    return app.exec()


if __name__ == "__main__":
    sys.exit(main())
