"""Render both Welcome routes without changing the host's network or preferences."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

os.environ["QT_QPA_PLATFORM"] = "offscreen"
os.environ["QT_QUICK_BACKEND"] = "software"

from PySide6.QtCore import QObject, QUrl, Signal, Slot, Qt
from PySide6.QtGui import QGuiApplication
from PySide6.QtQml import QQmlApplicationEngine
from PySide6.QtTest import QTest
from PySide6.QtQuick import QQuickWindow

project = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(project / "apps/welcome"))
from state import ADVANCED, ROUTES, checked, zones


class Preview(QObject):
    finished = Signal(bool)
    connection = Signal(bool)
    wifi = Signal("QVariantList")
    confirmed = None
    deferred = False

    @Slot("QVariantMap", bool, result=bool)
    def checkpoint(self, values, later):
        self.deferred = later
        self.draft = checked(values, catalog)
        return True

    @Slot("QVariantMap")
    def finish(self, values):
        self.confirmed = checked(values, catalog)
        self.finished.emit(True)

    @Slot()
    def refresh(self):
        self.connection.emit(False)

    @Slot(bool)
    def scan(self, rescan):
        self.wifi.emit([dict(name="Studio", signal=89), dict(name="Lab", signal=66)])

    @Slot(str, str, result=str)
    def clock(self, zone, region):
        return "20/12/2026 · 14:32 CET"

    @Slot(str, result=bool)
    def launch(self, key):
        return False


def check(root, output, mode, fr, preview):
    backend = Preview()
    engine = QQmlApplicationEngine()
    issues = []
    engine.warnings.connect(lambda messages: issues.extend(m.toString() for m in messages))
    initial = dict(ADVANCED, mode="express", page="mode", french=False, keyboard="us", theme="Eclipse", profiles=[])
    hardware = dict(cpu="Intel Core", ram=3.8, cores=2, disk=29.2, gpu="Virtio GPU", vm="KVM")
    engine.setInitialProperties(dict(initial=initial, backend=backend, catalog=catalog, preview=preview,
                                     reduceMotion=True, hardware=hardware, routes=ROUTES, zones=zones(), maps={}))
    engine.load(QUrl.fromLocalFile(str(root / "usr/share/myasec/welcome/Main.qml")))
    assert engine.rootObjects(), issues
    window = engine.rootObjects()[0]
    assert isinstance(window, QQuickWindow)
    window.resize(680, 470) if preview else window.resize(850, 606)
    QTest.qWait(240)
    def key(k, modifier=Qt.NoModifier):
        QTest.keyClick(window, k, modifier)
        QTest.qWait(35)
    def shot(name):
        QTest.qWait(50)
        tag = ("fr" if fr else "en") + "-" + mode + "-" + name
        assert window.grabWindow().save(str(output / (tag + ".png")))
    if fr:
        key(Qt.Key_L, Qt.ControlModifier)
    if mode == "custom":
        key(Qt.Key_2)
    assert window.property("mode") == mode
    for i, name in enumerate(ROUTES[mode]):
        if i:
            key(Qt.Key_Return)
        assert window.property("page") == name, (name, window.property("page"))
        if name == "basics":
            key(Qt.Key_2)
            key(Qt.Key_T, Qt.ControlModifier)
            key(Qt.Key_1)
            assert window.property("editing") and window.property("layoutCode") == "fr"
            key(Qt.Key_Escape)
        elif name == "access":
            if preview:
                key(Qt.Key_1)
                key(Qt.Key_2)
            key(Qt.Key_3)
        elif name == "region":
            key(Qt.Key_F, Qt.ControlModifier)
            for letter in "PARIS":
                key(ord(letter))
            key(Qt.Key_Return)
            assert window.property("zone") == "Europe/Paris"
            key(Qt.Key_2)
        elif name == "theme":
            key(Qt.Key_2)
        elif name == "profiles":
            for n in (range(49, 56) if preview else (Qt.Key_3, Qt.Key_4)):
                key(n)
        shot(name)
    assert backend.confirmed is None
    key(Qt.Key_Left)
    assert window.property("page") == ROUTES[mode][-2]
    key(Qt.Key_Return)
    key(Qt.Key_Return)
    if preview:
        assert backend.confirmed is None
    else:
        assert backend.confirmed["mode"] == mode and backend.confirmed["page"] == "review"
        assert backend.confirmed["profiles"] == ["devops", "cloud"]
        assert window.property("page") == "ready"
        shot("ready")
        key(Qt.Key_Return)
    assert not window.isVisible()
    assert not issues, issues


if __name__ == "__main__":
    app = QGuiApplication(sys.argv[:1])
    output = Path("out/welcome")
    output.mkdir(exist_ok=True, parents=True)
    catalog = json.loads((project / "packages/toolbox.json").read_text())["profiles"]
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        (root / "etc").mkdir()
        subprocess.run([sys.executable, project / "desktop/install.py", root], check=True)
        for mode in ROUTES:
            for fr in (True, False):
                check(root, output, mode, fr, not fr)
    print("Both routes passed in two languages, installed and live preview.")
