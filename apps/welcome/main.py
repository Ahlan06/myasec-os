"""Myasec Welcome runs in an ordinary Plasma session, with no privileged operations."""
from datetime import datetime
from zoneinfo import ZoneInfo
import json
import os
from pathlib import Path
import subprocess
import sys

from PySide6.QtCore import (QLockFile, QLocale, QObject, QProcess, QSettings, QStandardPaths,
                            QThread, QUrl, Signal, Slot)
from PySide6.QtGui import QGuiApplication, QIcon
from PySide6.QtQml import QQmlApplicationEngine

from devices import access_points, hardware, keymap
from state import ADVANCED, ROUTES, THEMES, checked, preferences, read, save, set_zone, zones

home = Path(__file__).resolve().parent
share = home.parent
live = Path("/run/archiso").exists()


def setting(file, group, key):
    return subprocess.check_output(["kreadconfig6", "--file", file, "--group", group,
                                    "--key", key], text=True, timeout=5).strip()


def defaults(catalog):
    current = setting("kdeglobals", "KDE", "LookAndFeelPackage")
    theme = next((name for name in THEMES if current == f"org.myasec.{name.lower()}.desktop"), "keep")
    layout = setting("kxkbrc", "Layout", "LayoutList") or "us"
    if layout not in ("fr", "us") or setting("kxkbrc", "Layout", "VariantList"):
        layout = "keep"
    selected = QSettings("Myasec", "Toolbox").value("choices", "").split()
    return dict(mode="express", page="mode", french=QLocale.system().language() == QLocale.Language.French,
                theme=theme, keyboard=layout, profiles=sorted(catalog.keys() & set(selected)))


class Apply(QThread):
    """Do not block the window while Plasma reloads the desktop."""
    def run(self):
        self.ok = False
        try:
            values = self.values
            if values["theme"] not in ("keep", self.current["theme"]):
                subprocess.run([sys.executable, str(share / "appearance.py"), "--apply",
                                values["theme"]], timeout=80, check=True)
            entries = preferences(values)
            if values["mode"] == "custom":
                if values["motion"] != self.current.get("motion", False):
                    entries.append(("kdeglobals", "KDE", "AnimationDurationFactor",
                                    "0" if values["motion"] else "1"))
                set_zone(Path(os.environ.get("XDG_CONFIG_HOME") or Path.home() / ".config"), values["zone"])
            for file, group, key, value in entries:
                subprocess.run(["kwriteconfig6", "--file", file, "--group", group, "--key", key,
                                value], check=True, timeout=5)
                if setting(file, group, key) != value:
                    raise RuntimeError("Could not save " + key)
            toolbox = QSettings("Myasec", "Toolbox")
            toolbox.setValue("choices", " ".join(sorted(values["profiles"])))
            toolbox.sync()
            if toolbox.status() != QSettings.Status.NoError:
                raise RuntimeError("Could not save Toolbox profiles")
            self.ok = True
        except (OSError, RuntimeError, subprocess.SubprocessError) as error:
            print("Welcome:", error, file=sys.stderr)


class Welcome(QObject):
    finished = Signal(bool)
    connection = Signal(bool)
    wifi = Signal("QVariantList")

    def __init__(self, path, catalog, current, record):
        super().__init__()
        self.path, self.catalog, self.current = path, catalog, current
        self.status = "later" if record.get("status") in ("later", "done") else "draft"
        self.worker = Apply(self)
        self.worker.current = current
        self.worker.finished.connect(self.applied)
        self.radio = QProcess(self)
        self.radio.finished.connect(self.radio_done)
        self.radio.errorOccurred.connect(lambda _: self.wifi.emit([]))
        self.network = QProcess(self)
        self.network.finished.connect(self.network_done)
        self.network.errorOccurred.connect(lambda _: self.connection.emit(False))

    @Slot("QVariantMap", bool, result=bool)
    def checkpoint(self, values, later=False):
        if live:
            return True
        try:
            save(self.path, values, self.catalog, "later" if later else self.status)
            return True
        except (OSError, ValueError, KeyError, TypeError):
            return False

    @Slot("QVariantMap")
    def finish(self, values):
        if live or self.worker.isRunning() or not self.checkpoint(values):
            self.finished.emit(False)
            return
        self.worker.values = checked(values, self.catalog)
        if self.worker.values["page"] != "review":
            self.finished.emit(False)
            return
        self.worker.start()

    @Slot()
    def applied(self):
        ok = self.worker.ok
        if ok:
            try:
                save(self.path, self.worker.values, self.catalog, "done")
            except OSError:
                ok = False
        self.finished.emit(ok)

    @Slot()
    def refresh(self):
        if self.network.state() == QProcess.ProcessState.NotRunning:
            self.network.start("nmcli", ["-t", "-f", "TYPE", "connection", "show", "--active"])

    @Slot(bool)
    def scan(self, rescan):
        if self.radio.state() == QProcess.ProcessState.NotRunning:
            self.radio.start("nmcli", ["-t", "--escape", "no", "-f", "SIGNAL,SSID",
                                       "device", "wifi", "list", "--rescan", "yes" if rescan else "no"])

    def radio_done(self, code, _status):
        data = bytes(self.radio.readAllStandardOutput())
        self.wifi.emit(access_points(data) if code == 0 else [])

    @Slot(str, str, result=str)
    def clock(self, zone, region):
        now = datetime.now(ZoneInfo(zone)) if zone in zones() else datetime.now().astimezone()
        return now.strftime("%d/%m/%Y · %H:%M %Z" if region == "fr_FR" else "%m/%d/%Y · %I:%M %p %Z")

    def network_done(self, code, _status):
        types = bytes(self.network.readAllStandardOutput()).splitlines()
        self.connection.emit(code == 0 and any(t in (b"802-3-ethernet", b"802-11-wireless",
                                                     b"ethernet", b"wifi", b"gsm") for t in types))

    @Slot(str, result=bool)
    def launch(self, key):
        actions = {
            "network": ["systemsettings", "kcm_networkmanagement"],
            "access": ["systemsettings", "kcm_access"],
            "display": ["systemsettings", "kcm_kscreen"],
            "privacy": ["systemsettings", "kcm_recentFiles"],
            "tour": [sys.executable, str(share / "tour/main.py")],
            "profiles": [sys.executable, str(share / "toolbox/main.py"), "--profiles"],
        }
        if key not in actions:
            return False
        try:
            subprocess.Popen(actions[key])
            return True
        except OSError:
            return False


def main():
    automatic = "--autostart" in sys.argv
    if automatic and live:
        return 0
    catalog = json.loads((share / "toolbox/toolbox.json").read_text())["profiles"]
    path = Path(os.environ.get("XDG_STATE_HOME") or Path.home() / ".local/state") / "myasec/welcome.json"
    app = QGuiApplication(sys.argv)
    app.setDesktopFileName("myasec-welcome")
    app.setWindowIcon(QIcon.fromTheme("myasec"))
    lock = QLockFile(QStandardPaths.writableLocation(QStandardPaths.RuntimeLocation) + "/myasec-welcome.lock")
    if not lock.tryLock(0):
        return 0
    record = {} if live else read(path, catalog)
    if automatic and record.get("status") in ("done", "later"):
        return 0
    current = defaults(catalog)
    current.update(ADVANCED)
    current["motion"] = setting("kdeglobals", "KDE", "AnimationDurationFactor") in ("0", "0.0", "0.00")
    start = dict(current)
    if record.get("status") in ("draft", "later"):
        start.update(checked(record, catalog))
    elif record.get("remember"):
        start.update({key: record[key] for key in ("mode", "large", "contrast", "remember")})
    backend = Welcome(path, catalog, current, record)
    engine = QQmlApplicationEngine()
    engine.setInitialProperties(dict(backend=backend, initial=start, catalog=catalog, preview=live,
                                     hardware=hardware(), reduceMotion=current["motion"], routes=ROUTES,
                                     zones=zones(), maps={layout: keymap(layout) for layout in ("us", "fr")}))
    engine.load(QUrl.fromLocalFile(str(home / "Main.qml")))
    if not engine.rootObjects():
        return 1
    return app.exec()


if __name__ == "__main__":
    sys.exit(main())
