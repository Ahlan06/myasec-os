"""Offline desktop tour. Launch only bundled applications and fixed theme names."""
import json
from pathlib import Path
import subprocess
import sys

from PySide6.QtCore import QObject, QLocale, QProcess, QUrl, Signal, Slot
from PySide6.QtGui import QGuiApplication, QIcon
from PySide6.QtQml import QQmlApplicationEngine

home = Path(__file__).resolve().parent
themes = ("Eclipse", "Azur", "Aurore")


def setting(group, key):
    try:
        return subprocess.check_output(
            ["kreadconfig6", "--file", "kdeglobals", "--group", group, "--key", key],
            timeout=3, text=True).strip()
    except (OSError, subprocess.SubprocessError):
        return ""


class Tour(QObject):
    applied = Signal(bool)

    def __init__(self):
        super().__init__()
        self.process = QProcess(self)
        self.process.finished.connect(lambda code, status: self.applied.emit(
            code == 0 and status == QProcess.ExitStatus.NormalExit))
        self.process.errorOccurred.connect(self.process_error)

    def process_error(self, error):
        if error == QProcess.ProcessError.FailedToStart:
            self.applied.emit(False)

    @Slot(int)
    def apply(self, index):
        if index not in range(len(themes)) or self.process.state() != QProcess.ProcessState.NotRunning:
            return
        self.process.start(sys.executable, [str(home.parent / "appearance.py"), "--apply", themes[index]])

    @Slot(str, result=bool)
    def open(self, task):
        actions = {
            "tools": [sys.executable, str(home.parent / "toolbox/main.py")],
            "profiles": [sys.executable, str(home.parent / "toolbox/main.py"), "--profiles"],
            "sample": ["wireshark", "-r", str(home.parent / "toolbox/example.pcap")],
        }
        if task not in actions:
            return False
        try:
            subprocess.Popen(actions[task])
        except OSError:
            return False
        return True


def main():
    app = QGuiApplication(sys.argv)
    app.setDesktopFileName("myasec-tour")
    app.setWindowIcon(QIcon.fromTheme("myasec"))
    backend = Tour()
    engine = QQmlApplicationEngine()
    active = setting("KDE", "LookAndFeelPackage")
    theme = next((i for i, t in enumerate(themes) if active == f"org.myasec.{t.lower()}.desktop"), -1)
    data = json.loads((home.parent / "toolbox/toolbox.json").read_text())
    motion = setting("KDE", "AnimationDurationFactor")
    engine.setInitialProperties(dict(
        backend=backend, currentTheme=theme, dark=app.palette().window().color().lightnessF() < 0.5,
        french=QLocale.system().language() == QLocale.Language.French,
        reduceMotion=motion in ("0", "0.0", "0.00"),
        packageCount=len({p for pkgs in data["base"].values() for p in pkgs}),
        profileCount=len(data["profiles"])))
    engine.load(QUrl.fromLocalFile(str(home / "Main.qml")))
    if not engine.rootObjects():
        return 1
    return app.exec()


if __name__ == "__main__":
    sys.exit(main())
