"""Shared Qt shell for Myasec Toolbox and Welcome. Each app registers its own actions."""
import ctypes
from pathlib import Path
import shutil
import subprocess

from PySide6.QtCore import QObject, Qt, Signal, Slot
from PySide6.QtWidgets import QApplication
from PySide6.QtWebEngineCore import QWebEnginePage, QWebEngineProfile, QWebEngineSettings
from PySide6.QtWebEngineWidgets import QWebEngineView
from PySide6.QtWebChannel import QWebChannel
from shiboken6 import getCppPointer

home = Path(__file__).resolve().parent


class WindowActions(QObject):
    maximized = Signal(bool)

    def __init__(self, view):
        super().__init__(view)
        self.view = view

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


class LocalPage(QWebEnginePage):
    def acceptNavigationRequest(self, url, kind, is_main_frame):
        # setHtml uses a data URL. Never transfer the bridge to another document.
        return is_main_frame and url.scheme() == "data" and self.url().isEmpty()

    def createWindow(self, kind):
        return None


class AppWindow(QWebEngineView):
    def __init__(self, title):
        super().__init__()
        self.setWindowFlags(Qt.Window | Qt.FramelessWindowHint)
        self.setAttribute(Qt.WA_TranslucentBackground)
        self.setWindowTitle(title)
        self.setMinimumSize(740, 475)
        self.resize(948, 614)
        self.setContextMenuPolicy(Qt.NoContextMenu)
        self.setAcceptDrops(False)

    def bind(self, **objects):
        self.channel = QWebChannel(self)
        for name, service in objects.items():
            self.channel.registerObject(name, service)
        self.profile = QWebEngineProfile(QApplication.instance())
        self.document = page = LocalPage(self.profile, self)
        page.setWebChannel(self.channel)
        page.setBackgroundColor(Qt.transparent)
        for attribute in ("LocalContentCanAccessFileUrls", "LocalContentCanAccessRemoteUrls",
                          "JavascriptCanOpenWindows", "LocalStorageEnabled", "PluginsEnabled"):
            page.settings().setAttribute(getattr(QWebEngineSettings.WebAttribute, attribute), False)
        self.setPage(page)

    def blur(self):
        path = home / "blur.so"
        if not path.exists():
            return False
        self.effects = ctypes.CDLL(str(path))
        self.effects.myasecBlur.argtypes = [ctypes.c_void_p]
        self.effects.myasecBlur.restype = ctypes.c_bool
        return self.effects.myasecBlur(getCppPointer(self.windowHandle())[0])

    def appearance(self):
        dark = self.palette().window().color().lightnessF() < 0.5
        blur = self.blur()
        wallpaper = None
        if not blur:
            # Software-rendered Plasma cannot always blur the surface below a window.
            name = "Eclipse" if dark else "Azur"
            if not dark and (home.parent / "Aurore-preview.png").exists() and shutil.which("kreadconfig6"):
                result = subprocess.run(["kreadconfig6", "--file", "kdeglobals", "--group", "General",
                                         "--key", "ColorScheme"], capture_output=True, text=True)
                if result.stdout.strip() == "MyasecAurore":
                    name = "Aurore"
            wallpaper = home.parent / (name + "-preview.png")
        return dark, blur, wallpaper
