"""Myasec Recovery. The Qt view runs as the desktop user, never as root."""
import json
from pathlib import Path
import re
import shutil
import sys

from PySide6.QtCore import QEvent, QLocale, QObject, QProcess, QUrl, Signal, Slot
from PySide6.QtGui import QIcon
from PySide6.QtWidgets import QApplication

home = Path(__file__).resolve().parent
sys.path.insert(0, str(home.parent / "toolbox"))
from frontend import render_shell
from shell import AppWindow, WindowActions

agent = "/usr/lib/myasec-recovery"


def declined(status, errors):
    """The user closed the authorization dialog, or did not pass it.

    pkexec has a dedicated status for a dismissed dialog, but the KDE agent ends
    the request without reporting a cancellation. pkexec then exits with 127,
    like for a missing agent. Only its untranslated message tells them apart.
    """
    return status == 126 or (status == 127 and b": Not authorized" in errors)


class Recovery(QObject):
    changed = Signal("QVariantMap")

    def __init__(self, live):
        super().__init__()
        self.live = live
        self.process = QProcess(self)
        # On the installed system, pkexec explains on stderr why it refused.
        self.process.setProcessChannelMode(QProcess.ForwardedErrorChannel if live else QProcess.SeparateChannels)
        self.process.finished.connect(self.finished)
        self.process.errorOccurred.connect(self.error)
        self.target = None
        self.points = []

    def busy(self):
        return self.process.state() != QProcess.NotRunning

    def error(self, code):
        if code == QProcess.FailedToStart:
            self.changed.emit({"error": "authorization"})

    @Slot()
    def refresh(self):
        if self.busy():
            return
        if self.live:
            self.target = None
            self.request({"action": "list"})
            return
        store = Path("/.snapshots")
        try:
            if not store.is_mount() or not Path("/etc/myasec-layout").is_file():
                print("Recovery error layout", flush=True)
                self.changed.emit({"error": "layout"})
                return
            names = [p.name for p in store.iterdir() if re.fullmatch(
                r"[0-9]{8}T[0-9]{6}Z-[a-f0-9]{8}-(manual|update|previous)", p.name)]
            self.changed.emit({"points": sorted(names, reverse=True), "free": shutil.disk_usage(store).free})
            print("Recovery loaded", len(names), flush=True)
        except OSError:
            print("Recovery error store", flush=True)
            self.changed.emit({"error": "failed"})

    @Slot()
    def create(self):
        if not self.busy() and not self.live:
            self.process.start("/usr/bin/pkexec", [agent, "manual"])

    def request(self, data):
        self.process.start("/usr/bin/sudo", ["-n", agent, "live"])
        self.process.write(json.dumps(data).encode() + b"\n")
        self.process.closeWriteChannel()

    @Slot(str)
    def restore(self, point):
        if not self.busy() and self.live and self.target and point in self.points:
            self.request({"action": "restore", "target": self.target, "point": point, "confirm": True})
            self.target = None
        else:
            self.changed.emit({"error": "selection"})

    def finished(self, status, reason):
        errors = bytes(self.process.readAllStandardError())
        if errors:
            print(errors.decode(errors="replace").strip(), file=sys.stderr, flush=True)
        if not self.live and reason == QProcess.NormalExit and declined(status, errors):
            self.process.readAllStandardOutput()
            print("Recovery cancelled", flush=True)
            self.refresh()
            return
        try:
            result = json.loads(bytes(self.process.readAllStandardOutput()))
            if status and "error" not in result:
                raise ValueError
            if "points" in result:
                self.target = {key: result[key] for key in ("device", "uuid", "serial")}
                self.points = result["points"]
        except (ValueError, KeyError, TypeError):
            result = {"error": "authorization" if status in (126, 127) else "failed"}
        if "error" in result:
            print("Recovery error", result["error"], flush=True)
        elif "restored" in result:
            print("Recovery activated", flush=True)
        elif "points" in result:
            print("Recovery loaded", len(self.points), flush=True)
        if "created" in result:
            self.refresh()
        else:
            self.changed.emit(result)


class RecoveryWindow(AppWindow):
    def __init__(self, backend):
        super().__init__("Myasec Recovery")
        self.backend = backend
        self.controls = WindowActions(self)
        self.bind(recovery=backend, controls=self.controls)

    def populate(self, french):
        dark, blur, wallpaper = self.appearance()
        if wallpaper and not wallpaper.exists():
            wallpaper = home.parents[1] / "desktop/art" / wallpaper.name
        config = dict(native=True, live=self.backend.live, dark=dark, blur=blur, french=french)
        web = home / "web"
        html = render_shell(config, wallpaper, (web / "recovery.js").read_text(),
                            (web / "recovery.css").read_text(), "Myasec Recovery")
        self.setHtml(html, QUrl("qrc:///myasec/"))

    def changeEvent(self, event):
        super().changeEvent(event)
        if hasattr(self, "controls") and event.type() == QEvent.WindowStateChange:
            self.controls.maximized.emit(self.isMaximized())

    def closeEvent(self, event):
        if self.backend.busy():
            event.ignore()
        else:
            super().closeEvent(event)


if __name__ == "__main__":
    app = QApplication(sys.argv)
    app.setDesktopFileName("myasec-recovery")
    app.setWindowIcon(QIcon.fromTheme("myasec"))
    backend = Recovery(Path("/run/archiso").exists())
    window = RecoveryWindow(backend)
    window.show()
    window.populate(QLocale.system().name().startswith("fr") or "--fr" in sys.argv)
    sys.exit(app.exec())
