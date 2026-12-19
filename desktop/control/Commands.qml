// SPDX-License-Identifier: GPL-3.0-or-later
// Adapted by Myasec OS, 2026-12-19, from the Golden Gate / Tahoe ControlCommands.qml.
// Copyright (C) 2026 Lester Cordero Murillo. See desktop/credits/Golden-Gate-NOTICE.
// https://github.com/lestercorderomurillo/macos-tahoe-liquid-kde
import QtQuick
import org.kde.plasma.plasma5support as Support

Support.DataSource {
    id: commands
    engine: "executable"
    readonly property string radio: "/usr/bin/python /usr/share/myasec/radios.py "
    readonly property var actions: ({
        settings: "systemsettings",
        appearance: "/usr/bin/python /usr/share/myasec/appearance.py",
        search: "krunner",
        network: "systemsettings kcm_networkmanagement",
        bluetooth: "systemsettings kcm_bluetooth",
        display: "systemsettings kcm_kscreen",
        audio: "systemsettings kcm_pulseaudio",
        overview: "dbus-send --session --type=method_call --dest=org.kde.kglobalaccel /component/kwin org.kde.kglobalaccel.Component.invokeShortcut string:Overview",
        capture: "spectacle -r -d 500",
        lock: "dbus-send --session --type=method_call --dest=org.freedesktop.ScreenSaver /ScreenSaver org.freedesktop.ScreenSaver.Lock"
    })
    property var radios: ({wifi: null, bluetooth: null, wired: false, connected: false})
    property bool reading: false
    signal failed()
    function launch(key) {
        if (actions[key]) connectSource(actions[key])
    }
    function refresh(action) {
        if (reading || !["status", "wifi-on", "wifi-off", "bt-on", "bt-off"].includes(action)) return
        reading = true
        connectSource(radio + action)
    }
    onNewData: (sourceName, data) => {
        disconnectSource(sourceName)
        if (sourceName.startsWith(radio)) {
            reading = false
            try {
                radios = JSON.parse(data.stdout)
                if (radios.failed) failed()
            } catch (e) { failed() }
        } else if (data["exit code"] !== 0) {
            failed()
        }
    }
}
