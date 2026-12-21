"""Render both Welcome routes without changing the host's network or preferences."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

os.environ["QT_QPA_PLATFORM"] = "offscreen"
os.environ["QTWEBENGINE_CHROMIUM_FLAGS"] = "--disable-gpu"

from PySide6.QtCore import QObject, Signal, Slot, Qt
from PySide6.QtGui import QColor, QFontDatabase, QPalette
from PySide6.QtWidgets import QApplication
from PySide6.QtTest import QTest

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


def check(output, mode, fr, preview):
    backend = Preview()
    issues = []
    initial = dict(ADVANCED, mode="express", page="mode", french=False, keyboard="us", theme="Eclipse", profiles=[])
    hardware = dict(cpu="Intel Core", ram=3.8, cores=2, disk=29.2, gpu="Virtio GPU", vm="KVM")
    window = WelcomeWindow(backend)
    window.page().javaScriptConsoleMessage = lambda level, text, line, url: issues.append((line, text))
    window.resize(680, 470) if preview else window.resize(948, 614)
    window.show()
    window.populate(dict(initial=initial, catalog=catalog, preview=preview,
                         reduceMotion=True, hardware=hardware, routes=ROUTES, zones=zones(),
                         maps={"fr": {"24:0": "a"}}))
    def js(code):
        response = []
        window.page().runJavaScript(code, response.append)
        for _ in range(160):
            if response:
                return response[0]
            QTest.qWait(15)
        raise AssertionError((code, issues))

    for _ in range(300):
        if getattr(backend, "draft", None):
            break
        QTest.qWait(25)
    assert getattr(backend, "draft", None), issues
    assert js('document.querySelector("#frame") !== null')
    assert js('typeof backend.install === "undefined" && typeof controls.windowAction==="function"')
    assert js('document.querySelector("#nav [aria-current]").dataset.page') == "mode"


    def key(k, modifier=Qt.NoModifier):
        QTest.keyClick(window.focusProxy() or window, k, modifier)
        QTest.qWait(80)

    def shot(name):
        QTest.qWait(50)
        tag = ("fr" if fr else "en") + "-" + mode + "-" + name
        assert window.grab().save(str(output / (tag + ".png")))
    if fr:
        key(Qt.Key_L, Qt.ControlModifier)
    if mode == "custom":
        key(Qt.Key_2)
    assert js("state.mode") == mode
    for i, name in enumerate(ROUTES[mode]):
        if i:
            key(Qt.Key_Return)
        assert js("state.page") == name, (name, js("state.page"))
        if name == "basics":
            key(Qt.Key_2)
            key(Qt.Key_T, Qt.ControlModifier)
            key(Qt.Key_1)
            assert js('document.activeElement.id === "sample"') and js("state.keyboard") == "fr"
            js("""document.getElementById('sample').dispatchEvent(new KeyboardEvent(
                  'keydown', {code:'KeyQ',key:'q',bubbles:true,cancelable:true}))""")
            assert js("document.getElementById('sample').value") == "1a"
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
            assert js("state.zone") == "Europe/Paris"
            key(Qt.Key_2)
        elif name == "network":
            assert js('view.innerText.includes("Studio")')
            backend.wifi.emit([dict(name="<img src=x>", signal=80)])
            QTest.qWait(60)
            assert js('view.innerText.includes("<img src=x>") && !view.querySelector("img")')
            backend.scan(False)
        elif name == "theme":
            key(Qt.Key_2)
        elif name == "profiles":
            for n in (range(49, 56) if preview else (Qt.Key_3, Qt.Key_4)):
                key(n)
        shot(name)
    assert backend.confirmed is None
    assert js("document.querySelectorAll('#nav [data-page]').length") == len(ROUTES[mode])
    assert backend.draft["page"] == "review"
    if mode == "custom":
        assert backend.draft["zone"] == "Europe/Paris"
        assert backend.draft["region"] == "fr_FR" and backend.draft["motion"]
    else:
        assert "zone" not in backend.draft
    key(Qt.Key_Left)
    assert js("state.page") == ROUTES[mode][-2]
    key(Qt.Key_Return)
    key(Qt.Key_Return)
    if preview:
        assert backend.confirmed is None
    else:
        assert backend.confirmed["mode"] == mode and backend.confirmed["page"] == "review"
        assert backend.confirmed["profiles"] == ["devops", "cloud"]
        assert js("state.page") == "ready"
        shot("ready")
        key(Qt.Key_Return)
    assert not window.isVisible()
    assert not issues, issues
    window.deleteLater()
    QTest.qWait(50)


if __name__ == "__main__":
    app = QApplication(sys.argv[:1])
    app.setQuitOnLastWindowClosed(False)
    if os.environ.get("MYASEC_TEST_FONT"):
        QFontDatabase.addApplicationFont(os.environ["MYASEC_TEST_FONT"])
    palette = app.palette()
    palette.setColor(QPalette.Window, QColor("#1e1e20"))
    app.setPalette(palette)
    output = Path("out/welcome")
    output.mkdir(exist_ok=True, parents=True)
    catalog = json.loads((project / "packages/toolbox.json").read_text())["profiles"]
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        (root / "etc").mkdir()
        subprocess.run([sys.executable, project / "desktop/install.py", root], check=True)
        share = root / "usr/share/myasec"
        # packages/stage.py supplies these files alongside desktop/install.py.
        shutil.copytree(project / "apps/toolbox", share / "toolbox")
        sys.path.insert(0, str(share / "welcome"))
        from view import WelcomeWindow
        for mode in ROUTES:
            for fr in (True, False):
                check(output, mode, fr, not fr)
    print("Both routes passed in two languages, installed and live preview.")
