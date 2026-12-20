"""Render all Welcome pages without touching the host's session, network or preferences."""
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


class Preview(QObject):
    finished = Signal(bool)
    connection = Signal(bool)
    confirmed = None
    deferred = False

    @Slot("QVariantMap", bool, result=bool)
    def checkpoint(self, values, later):
        self.deferred = later
        self.draft = values
        return True

    @Slot("QVariantMap")
    def finish(self, values):
        self.confirmed = values
        self.finished.emit(True)

    @Slot()
    def refresh(self):
        self.connection.emit(False)

    @Slot(result=bool)
    def connections(self):
        return False


def check(root, output, fr, preview):
    backend = Preview()
    engine = QQmlApplicationEngine()
    issues = []
    engine.warnings.connect(lambda messages: issues.extend(m.toString() for m in messages))
    catalog = json.loads((project / "packages/toolbox.json").read_text())["profiles"]
    initial = dict(page=0, french=False, keyboard="us", theme="Eclipse", profiles=[])
    engine.setInitialProperties(dict(initial=initial, backend=backend, catalog=catalog, preview=preview,
                                     reduceMotion=fr, hardware="2 CPU  ·  3.8 GiB RAM"))
    engine.load(QUrl.fromLocalFile(str(root / "usr/share/myasec/welcome/Main.qml")))
    assert engine.rootObjects(), issues
    window = engine.rootObjects()[0]
    assert isinstance(window, QQuickWindow)
    if not fr:
        window.resize(680, 470)
    QTest.qWait(200)
    def key(k):
        QTest.keyClick(window, k)
        QTest.qWait(40)
    for i, name in enumerate(("language", "keyboard", "network", "theme", "profiles", "review")):
        if i:
            key(Qt.Key_Return)
        assert window.property("page") == i
        if fr and i in (0, 1, 3):
            key(Qt.Key_2)
        if i == 4:
            for n in ((Qt.Key_3, Qt.Key_4) if fr else range(49, 56)):
                key(n)
        QTest.qWait(410 if not fr else 60)
        tag = ("fr" if fr else "en") + "-" + name
        assert window.grabWindow().save(str(output / (tag + ".png")))
    assert backend.confirmed is None
    key(Qt.Key_Left)
    assert window.property("page") == 4
    key(Qt.Key_Return)
    key(Qt.Key_Return)
    assert not window.isVisible()
    if preview:
        assert backend.confirmed is None
    else:
        assert backend.confirmed == dict(page=5, french=True, keyboard="fr", theme="Azur",
                                         profiles=["devops", "cloud"]), backend.confirmed
    assert not issues, issues


if __name__ == "__main__":
    app = QGuiApplication(sys.argv[:1])
    output = Path("out/welcome")
    output.mkdir(exist_ok=True, parents=True)
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        (root / "etc").mkdir()
        subprocess.run([sys.executable, project / "desktop/install.py", root], check=True)
        for fr in (True, False):
            check(root, output, fr, not fr)
    print("Welcome: 12 screens, offline, preview, profile selection and confirmation passed.")
