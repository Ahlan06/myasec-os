"""Render staged QML without a desktop session, real application launches or theme changes."""
import argparse
import os
from pathlib import Path
import subprocess
import sys
import tempfile

os.environ["QT_QPA_PLATFORM"] = "offscreen"
os.environ["QT_QUICK_BACKEND"] = "software"

from PySide6.QtCore import QObject, QUrl, Signal, Slot, Qt
from PySide6.QtGui import QGuiApplication
from PySide6.QtQuick import QQuickWindow
from PySide6.QtQml import QQmlApplicationEngine
from PySide6.QtTest import QTest


class Preview(QObject):
    applied = Signal(bool)

    def __init__(self):
        super().__init__()
        self.calls = []

    @Slot(int)
    def apply(self, selection):
        self.calls.append(selection)
        self.applied.emit(True)

    @Slot(str, result=bool)
    def open(self, action):
        self.calls.append(action)
        return True


def render(root, output, playback):
    warnings = []
    preview = Preview()
    engine = QQmlApplicationEngine()
    engine.warnings.connect(lambda messages: warnings.extend(m.toString() for m in messages))
    engine.setInitialProperties(dict(backend=preview, currentTheme=0, dark=True, french=False,
                                     reduceMotion=False, packageCount=71, profileCount=7))
    engine.load(QUrl.fromLocalFile(str(root / "usr/share/myasec/tour/Main.qml")))
    assert engine.rootObjects(), warnings
    window = engine.rootObjects()[0]
    assert isinstance(window, QQuickWindow)
    for lang, dark, width, height in [("en", True, 990, 610), ("fr", False, 700, 450)]:
        window.resize(width, height)
        window.setProperty("dark", dark)
        window.setProperty("reduceMotion", not dark)
        if lang == "fr":
            QTest.keyClick(window, Qt.Key_L, Qt.ControlModifier)
        assert window.property("french") == (lang == "fr")
        for index, tag in enumerate(["overview", "theme", "shortcuts", "tools"]):
            QTest.keyClick(window, Qt.Key_Right if index else Qt.Key_Home)
            QTest.qWait(900 if index == 0 else 600)
            assert window.property("page") == index
            if index == 1:
                QTest.keyClick(window, Qt.Key_2 if dark else Qt.Key_3)
                assert window.property("preview") == (1 if dark else 2)
                QTest.qWait(100)
            assert window.grabWindow().save(str(output / f"{lang}-{tag}.png"))
    assert not preview.calls, "Preview triggered an application or changed a theme"
    window.applyTheme()
    assert preview.calls == [2] and window.property("currentTheme") == 2
    if playback:
        QTest.keyClick(window, Qt.Key_Home)
        QTest.qWait(500)
        window.playback()
        QTest.qWait(4100)
        window.playback()
        QTest.qWait(5100)
        assert window.property("page") == 0 and not window.property("playing")
        window.playback()
        QTest.qWait(5300)
        assert window.property("page") == 1
        QTest.qWait(25700)
        assert window.property("finished")
        window.playback()
        assert window.property("page") == 0 and window.property("playing")
    QTest.keyClick(window, Qt.Key_Escape)
    QTest.qWait(100)
    assert not window.isVisible()
    assert not warnings, warnings


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, default=Path("out/tour"))
    parser.add_argument("--playback", action="store_true")
    args = parser.parse_args()
    args.out.mkdir(exist_ok=True, parents=True)
    project = Path(__file__).resolve().parents[2]
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        (root / "etc").mkdir()
        subprocess.run([sys.executable, project / "desktop/install.py", root], check=True)
        app = QGuiApplication(sys.argv[:1])
        render(root, args.out, args.playback)
    print("Tour passed in English and French. Captures in", args.out)
