"""Exercise the production Welcome backend with an isolated settings store and fake KDE."""
from pathlib import Path
import json
import os
import sys
import tempfile
from unittest.mock import patch

os.environ["QT_QPA_PLATFORM"] = "offscreen"
os.environ["QT_QUICK_BACKEND"] = "software"

from PySide6.QtCore import QSettings, QTimer
from PySide6.QtGui import QGuiApplication

project = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(project / "apps/welcome"))
import main as welcome
from state import read


def apply(backend, values):
    results = []
    backend.finished.connect(results.append)
    backend.finished.connect(app.quit)
    timeout = QTimer()
    timeout.setSingleShot(True)
    timeout.timeout.connect(app.quit)
    timeout.start(5000)
    QTimer.singleShot(0, lambda: backend.finish(values))
    app.exec()
    timeout.stop()
    backend.finished.disconnect()
    assert len(results) == 1
    return results[0]


def check(root):
    catalog = json.loads((project / "packages/toolbox.json").read_text())["profiles"]
    path = root / "state/myasec/welcome.json"
    store = root / "Toolbox.conf"
    def settings(*args):
        assert args == ("Myasec", "Toolbox")
        return QSettings(str(store), QSettings.IniFormat)
    current = dict(mode="express", page="mode", french=False, keyboard="us", theme="Eclipse", profiles=[])
    draft = dict(mode="custom", page="profiles", french=True, keyboard="fr", theme="Azur", profiles=["devops", "cloud"])
    final = dict(draft, page="review")
    written = {}
    def run(argv, **kwargs):
        assert kwargs["check"] and kwargs["timeout"] > 0
        if argv[0] == "kwriteconfig6":
            written[argv[2], argv[4], argv[6]] = argv[7]
        else:
            assert argv == [sys.executable, str(welcome.share / "appearance.py"), "--apply", "Azur"]
    with patch.object(welcome, "QSettings", side_effect=settings) as factory, \
         patch.object(welcome, "setting", side_effect=lambda *keys: written[keys]), \
         patch.object(welcome.subprocess, "run", side_effect=run) as commands, \
         patch.object(welcome, "live", False):
        factory.Status = QSettings.Status
        backend = welcome.Welcome(path, catalog, current, {})
        with patch.object(welcome, "live", True):
            assert backend.checkpoint(draft, False)
            assert not apply(backend, final)
            assert not path.exists()
        assert backend.checkpoint(draft, True)
        record = read(path, catalog)
        assert record["status"] == "later" and record["page"] == "profiles"
        resumed = welcome.Welcome(path, catalog, current, record)
        assert resumed.checkpoint(final, False)
        assert read(path, catalog)["status"] == "later"
        assert not commands.called and not store.exists()
        assert not apply(resumed, draft)
        assert not commands.called
        commands.side_effect = OSError("Simulated theme failure")
        assert not apply(resumed, final)
        assert read(path, catalog)["status"] != "done" and not store.exists()
        commands.side_effect = run
        assert apply(resumed, final)
        assert read(path, catalog)["status"] == "done"
        assert written["plasma-localerc", "Formats", "LANG"] == "fr_FR.UTF-8"
        assert written["kxkbrc", "Layout", "LayoutList"] == "fr"
        assert settings("Myasec", "Toolbox").value("choices") == "cloud devops"
        assert len(written) == 5
        assert read(path, catalog) == {"status": "done"}
        with patch.dict(os.environ, XDG_CONFIG_HOME=str(root / "config")):
            assert apply(resumed, dict(final, motion=True, zone="Europe/Paris", region="fr_FR"))
            assert written["kdeglobals", "KDE", "AnimationDurationFactor"] == "0"
            assert written["plasma-localerc", "Formats", "LC_TIME"] == "fr_FR.UTF-8"
            assert (root / "config/plasma-workspace/env/90-myasec-timezone.sh").is_file()
    # Exercise the actual entry point, including QLockFile.tryLock in the installed Qt binding.
    (root / "toolbox").mkdir()
    (root / "toolbox/toolbox.json").write_text(json.dumps(dict(profiles=catalog)))
    with patch.object(welcome, "share", root), patch.object(welcome, "live", False), \
         patch.object(welcome, "QGuiApplication", return_value=app), \
         patch.object(welcome, "QStandardPaths") as paths, \
         patch.dict(os.environ, XDG_STATE_HOME=str(root / "state")), \
         patch.object(sys, "argv", ["welcome", "--autostart"]), \
         patch.object(welcome, "defaults", side_effect=AssertionError("Unexpected second setup")):
        paths.writableLocation.return_value = str(root)
        assert welcome.main() == 0
        assert not (root / "myasec-welcome.lock").exists()
    print("Welcome: Live isolation, defer, failure, retry, Toolbox handoff and session lock passed.")


if __name__ == "__main__":
    app = QGuiApplication(sys.argv[:1])
    with tempfile.TemporaryDirectory() as tmp:
        check(Path(tmp))
