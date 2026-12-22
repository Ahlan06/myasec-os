"""Recovery's reaction to pkexec, with a real process and no privilege or window."""
from pathlib import Path
import sys

from PySide6.QtCore import QCoreApplication, QEventLoop, QTimer

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "apps/recovery"))
import main

REFUSED = "Error executing command as another user: Not authorized\n\nThis incident has been reported."
# Status, stderr, stdout, then what the window must do.
CASES = {
    "KDE agent, dialog cancelled": (127, REFUSED, "", "refresh"),
    "agent that reports a dismissal": (126, "Error executing command as another user: Request dismissed", "", "refresh"),
    "no agent running": (127, "Error executing command as another user: No authentication agent found.", "", "authorization"),
    "pkexec without a reason": (127, "", "", "authorization"),
    "helper out of space": (1, "", '{"error":"space"}', "space"),
    "helper message that looks like a refusal": (1, REFUSED, '{"error":"space"}', "space"),
    "point created": (0, "", '{"created":"20261222T100000Z-00000000-manual"}', "refresh"),
}

app = QCoreApplication([])
for name, (status, errors, output, expected) in CASES.items():
    backend = main.Recovery(live=False)
    seen = []
    loop = QEventLoop()
    backend.refresh = lambda: (seen.append("refresh"), loop.quit())
    backend.changed.connect(lambda result: (seen.append(result["error"]), loop.quit()))
    backend.process.start("/bin/sh", ["-c", 'printf %s "$1" >&2; printf %s "$2"; exit "$3"', "sh", errors, output, str(status)])
    QTimer.singleShot(5000, loop.quit)
    loop.exec()
    assert seen == [expected], (name, seen)
    assert not backend.busy(), name
print("Recovery passed:", ", ".join(CASES))
