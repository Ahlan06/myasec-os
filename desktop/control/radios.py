"""One-shot NetworkManager/BlueZ adapter. No shell, elevated access or daemon."""
import json
import os
import subprocess
import sys


def run(*argv):
    try:
        result = subprocess.run(argv, capture_output=True, text=True, timeout=4,
                                env={**os.environ, "LC_ALL": "C"})
        if result.returncode == 0:
            return result.stdout.strip()
    except (OSError, subprocess.TimeoutExpired):
        pass
    return None


def state():
    devices = run("nmcli", "-t", "-f", "TYPE,STATE", "device") or ""
    wifi = None
    if "wifi:" in devices:
        radio = run("nmcli", "radio", "wifi")
        if radio in ("enabled", "disabled"):
            wifi = radio == "enabled"
    info = run("bluetoothctl", "show") or ""
    bluetooth = None if "Powered:" not in info else "Powered: yes" in info
    return {"wifi": wifi, "bluetooth": bluetooth, "wired": "ethernet:connected" in devices,
            "connected": "wifi:connected" in devices}


if __name__ == "__main__":
    actions = {"wifi-on": ("nmcli", "radio", "wifi", "on"),
               "wifi-off": ("nmcli", "radio", "wifi", "off"),
               "bt-on": ("bluetoothctl", "power", "on"),
               "bt-off": ("bluetoothctl", "power", "off")}
    action = sys.argv[1]
    if action not in (*actions, "status"):
        raise SystemExit(2)
    failed = action != "status" and run(*actions[action]) is None
    print(json.dumps({**state(), "failed": failed}))
