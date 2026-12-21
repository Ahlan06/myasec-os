"""Render Welcome inside the Toolbox window without exposing Toolbox actions."""
import base64
from pathlib import Path
import sys

from PySide6.QtCore import QEvent, QUrl

home = Path(__file__).resolve().parent
sys.path.insert(0, str(home.parent / "toolbox"))
from frontend import render_shell
from shell import AppWindow, WindowActions


class WelcomeWindow(AppWindow):
    def __init__(self, backend):
        super().__init__("Myasec Welcome")
        self.setMinimumSize(680, 470)
        self.backend = backend
        self.controls = WindowActions(self)
        self.bind(welcome=backend, controls=self.controls)

    def populate(self, options):
        dark, blur, wallpaper = self.appearance()
        web = home / "web"
        # Only the small desktop previews are embedded. The system wallpaper
        # and network names are never supplied as external web resources.
        previews = {}
        for name in ("Eclipse", "Azur", "Aurore"):
            image = home.parent / (name + "-preview.png")
            if not image.exists():  # Running from a checkout
                image = home.parents[1] / "desktop/art" / image.name
            previews[name] = "data:image/png;base64," + base64.b64encode(image.read_bytes()).decode()
        if wallpaper and not wallpaper.exists():
            wallpaper = home.parents[1] / "desktop/art" / wallpaper.name
        config = dict(options, native=True, dark=dark, blur=blur, previews=previews)
        html = render_shell(config, wallpaper, (web / "welcome.js").read_text(),
                            (web / "welcome.css").read_text(), "Myasec Welcome")
        self.setHtml(html, QUrl("qrc:///myasec/"))

    def changeEvent(self, event):
        super().changeEvent(event)
        if hasattr(self, "controls") and event.type() == QEvent.WindowStateChange:
            self.controls.maximized.emit(self.isMaximized())

    def closeEvent(self, event):
        if getattr(self.backend, "worker", None) and self.backend.worker.isRunning():
            event.ignore()
        else:
            super().closeEvent(event)
