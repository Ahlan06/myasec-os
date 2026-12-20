"""Myasec Toolbox. A self-contained web view with narrow, fixed native actions."""
import ctypes
import json
from pathlib import Path
import subprocess
import sys

from PySide6.QtCore import QEvent, QObject, QLocale, QSettings, Qt, QUrl, Signal, Slot
from PySide6.QtGui import QIcon
from PySide6.QtWidgets import QApplication
from PySide6.QtWebEngineCore import QWebEnginePage, QWebEngineProfile, QWebEngineSettings
from PySide6.QtWebEngineWidgets import QWebEngineView
from PySide6.QtWebChannel import QWebChannel
from shiboken6 import getCppPointer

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
    "btop": ["konsole", "--separate", "-e", "btop"],
    "Kate": ["kate"],
    "Konsole": ["konsole", "--separate"],
    "Dolphin": ["dolphin"],
    "System Monitor": ["plasma-systemmonitor"],
}


class Toolbox(QObject):
    maximized = Signal(bool)
    updated = Signal("QVariantMap")

    def __init__(self, view):
        super().__init__(view)
        self.view = view
        self.data = load(home / "toolbox.json")
        self.sizes = json.loads((home / "sizes.json").read_text())
        self.settings = QSettings("Myasec", "Toolbox")
        self.choices = set(self.settings.value("choices", "").split()) & self.data["profiles"].keys()
        self.installed = set()
        self.loaded = False

    @Slot()
    def ready(self):
        self.loaded = True
        self.maximized.emit(self.view.isMaximized())
        print("Myasec Toolbox ready", flush=True)

    @Slot(str)
    def windowAction(self, command):
        if command == "close":
            self.view.close()
        elif command == "minimize":
            self.view.showMinimized()
        elif command == "maximize":
            self.view.showNormal() if self.view.isMaximized() else self.view.showMaximized()
        elif command == "move":
            self.view.windowHandle().startSystemMove()

    @Slot(int, int)
    def resizeEdge(self, x, y):
        if self.view.isMaximized() or x not in (-1, 0, 1) or y not in (-1, 0, 1):
            return
        edges = Qt.Edge(0)
        if x:
            edges |= Qt.LeftEdge if x < 0 else Qt.RightEdge
        if y:
            edges |= Qt.TopEdge if y < 0 else Qt.BottomEdge
        if edges:
            self.view.windowHandle().startSystemResize(edges)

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


class LocalPage(QWebEnginePage):
    def acceptNavigationRequest(self, url, kind, is_main_frame):
        # setHtml uses a data URL. Never transfer the bridge to another document.
        return is_main_frame and url.scheme() == "data" and self.url().isEmpty()

    def createWindow(self, kind):
        return None


class Window(QWebEngineView):
    def __init__(self):
        super().__init__()
        self.setWindowFlags(Qt.Window | Qt.FramelessWindowHint)
        self.setAttribute(Qt.WA_TranslucentBackground)
        self.setWindowTitle("Myasec Toolbox")
        self.setMinimumSize(740, 475)
        self.resize(948, 614)
        self.setContextMenuPolicy(Qt.NoContextMenu)
        self.setAcceptDrops(False)
        self.backend = Toolbox(self)
        self.channel = QWebChannel(self)
        self.channel.registerObject("toolbox", self.backend)
        self.profile = QWebEngineProfile(QApplication.instance())
        self.document = page = LocalPage(self.profile, self)
        page.setWebChannel(self.channel)
        page.setBackgroundColor(Qt.transparent)
        for attribute in ("LocalContentCanAccessFileUrls", "LocalContentCanAccessRemoteUrls",
                          "JavascriptCanOpenWindows", "LocalStorageEnabled", "PluginsEnabled"):
            page.settings().setAttribute(getattr(QWebEngineSettings.WebAttribute, attribute), False)
        self.setPage(page)

    def changeEvent(self, event):
        super().changeEvent(event)
        if hasattr(self, "backend") and self.backend.loaded:
            if event.type() == QEvent.WindowStateChange:
                self.backend.maximized.emit(self.isMaximized())
            if event.type() == QEvent.ActivationChange and self.isActiveWindow():
                self.backend.updated.emit(self.backend.refresh())

    def blur(self):
        path = home / "blur.so"
        if not path.exists():
            return False
        self.effects = ctypes.CDLL(str(path))
        self.effects.myasecBlur.argtypes = [ctypes.c_void_p]
        self.effects.myasecBlur.restype = ctypes.c_bool
        return self.effects.myasecBlur(getCppPointer(self.windowHandle())[0])

    def populate(self, profiles=False):
        dark = self.palette().window().color().lightnessF() < 0.5
        blur = self.blur()
        wallpaper = None
        if not blur:
            # Software-rendered Plasma cannot always blur the surface below a window.
            name = "Eclipse" if dark else "Azur"
            if not dark and (home.parent / "Aurore-preview.png").exists():
                result = subprocess.run(["kreadconfig6", "--file", "kdeglobals", "--group", "General",
                                         "--key", "ColorScheme"], capture_output=True, text=True)
                if result.stdout.strip() == "MyasecAurore":
                    name = "Aurore"
            wallpaper = home.parent / (name + "-preview.png")
        config = dict(native=True, live=live, groups=self.backend.data, dark=dark, blur=blur,
                      page="profiles" if profiles else "cyber", status=self.backend.refresh(),
                      favorites=self.backend.settings.value("favorites", [], type=list) or [],
                      french=QLocale.system().language() == QLocale.Language.French)
        self.setHtml(render(config, wallpaper), QUrl("qrc:///myasec/"))


def main():
    app = QApplication(sys.argv)
    app.setDesktopFileName("myasec-toolbox")
    app.setWindowIcon(QIcon.fromTheme("myasec-toolbox"))
    window = Window()
    window.show()
    window.populate("--profiles" in sys.argv)
    return app.exec()


if __name__ == "__main__":
    sys.exit(main())
