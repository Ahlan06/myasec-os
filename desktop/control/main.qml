// SPDX-License-Identifier: GPL-3.0-only
// Myasec OS, 2026-12-19. Panel layout adapted from PearUI's MIT ControlCenterWindow.xaml.
// Copyright (c) 2026 Guru Swarupa. Full notices are in /usr/share/licenses/myasec-desktop.
pragma ComponentBehavior: Bound
import QtQuick
import QtQuick.Layouts
import QtQuick.Templates as T
import QtQuick.Controls as QQC
import org.kde.kirigami as Kirigami
import org.kde.plasma.plasmoid
import org.kde.plasma.private.volume as Audio
import org.kde.plasma.private.brightnesscontrolplugin as Light
import org.kde.plasma.private.mpris as Media
import org.kde.notificationmanager as Notifications

PlasmoidItem {
    id: root
    readonly property bool fr: Qt.locale().name.startsWith("fr")
    function tr(en, french) { return fr ? french : en }
    readonly property bool dark: Kirigami.Theme.backgroundColor.hslLightness < .5
    readonly property color ink: dark ? "#f8f8ff" : "#182238"
    readonly property color quiet: dark ? "#bfc2d3" : "#4e586a"
    readonly property color glass: dark ? "#19ffffff" : "#bfffffff"
    readonly property color rim: dark ? "#1cffffff" : "#50ffffff"
    readonly property var sink: Audio.PreferredDevice.sink
    readonly property bool audioReady: !!sink && sink.name !== "auto_null"
    readonly property var player: media.currentPlayer
    property date now: new Date()
    readonly property bool focused: notifications.notificationsInhibitedUntil > now
    readonly property string off: tr("Off", "Désactivé")
    readonly property string onText: tr("On", "Activé")
    readonly property string titleText: tr("Control Center", "Centre de contrôle")
    toolTipMainText: titleText
    toolTipSubText: "Meta + Shift + C"
    preferredRepresentation: compactRepresentation
    activationTogglesExpanded: true
    function open(action) {
        expanded = false
        commands.launch(action)
    }
    function toggleFocus() {
        now = new Date()
        notifications.notificationsInhibitedUntil = new Date(now.getTime() + (focused ? -1000 : 3600000))
        notifications.save()
    }
    onExpandedChanged: isOpen => {
        if (isOpen) {
            now = new Date()
            commands.refresh("status")
            console.info("Myasec Control Center open", dark ? "dark" : "light")
        }
    }

    Notifications.Settings { id: notifications }
    Light.ScreenBrightnessControl { id: light }
    Media.Mpris2Model { id: media }
    Commands { id: commands; onFailed: errorTimer.restart() }
    Timer { id: errorTimer; interval: 3500 }
    Timer {
        running: root.expanded
        interval: 8000
        repeat: true
        onTriggered: { root.now = new Date(); commands.refresh("status") }
    }

    component Action: T.AbstractButton {
        id: tileButton
        property string symbol
        property string detail: ""
        property color tint: root.ink
        property color surface: "transparent"
        property color circle: "transparent"
        property bool centered: false
        property int iconSize: 18
        property int bubbleSize: 30
        property int rounding: 15
        property bool tiles: false
        focusPolicy: Qt.StrongFocus
        hoverEnabled: true
        implicitHeight: 36
        implicitWidth: 34
        opacity: enabled ? 1 : .48
        Accessible.name: text + (detail ? ", " + detail : "")
        QQC.ToolTip.visible: hovered && centered
        QQC.ToolTip.delay: 700
        QQC.ToolTip.text: text
        background: Rectangle {
            radius: tileButton.rounding
            color: tileButton.down ? Qt.rgba(.42,.52,.85,.30)
                   : tileButton.hovered ? (root.dark ? "#30ffffff" : "#16004488") : tileButton.surface
            border.width: tileButton.visualFocus ? 2 : 0
            border.color: Kirigami.Theme.highlightColor
        }
        contentItem: Item {
            Rectangle {
                id: bubble
                width: tileButton.bubbleSize
                height: width
                radius: width / 2
                color: tileButton.circle
                x: tileButton.centered || tileButton.tiles ? (parent.width-width)/2 : 5
                y: tileButton.tiles ? 6 : (parent.height-height)/2
                Kirigami.Icon {
                    anchors.centerIn: parent
                    width: tileButton.iconSize
                    height: width
                    source: tileButton.symbol
                    color: tileButton.tint
                    isMask: true
                }
            }
            Column {
                visible: !tileButton.centered
                x: tileButton.tiles ? 1 : bubble.x + bubble.width + 8
                y: tileButton.tiles ? bubble.y + bubble.height + 1 : (parent.height-height)/2
                width: parent.width - x - 2
                spacing: 1
                Text {
                    width: parent.width
                    text: tileButton.text
                    color: root.ink
                    font.pixelSize: tileButton.tiles ? 11 : 13
                    font.weight: Font.DemiBold
                    horizontalAlignment: tileButton.tiles ? Text.AlignHCenter : Text.AlignLeft
                    elide: Text.ElideRight
                }
                Text {
                    visible: !!tileButton.detail
                    text: tileButton.detail
                    color: root.quiet
                    font.pixelSize: 11
                    width: parent.width
                    elide: Text.ElideRight
                }
            }
        }
    }
    component Card: Rectangle {
        color: root.glass
        radius: 19
        border.color: root.rim
        Layout.fillWidth: true
    }
    component Quick: Action {
        Layout.fillWidth: true
        Layout.fillHeight: true
        tiles: true
        surface: root.glass
        iconSize: 21
    }
    component Mini: Action {
        centered: true
        Layout.preferredWidth: 30
        Layout.preferredHeight: 30
    }

    compactRepresentation: Row {
        Layout.minimumWidth: 62
        Layout.preferredWidth: 62
        Layout.maximumWidth: 62
        Action {
            height: parent.height
            width: 30
            centered: true
            symbol: "search"
            text: root.tr("Search", "Rechercher")
            onClicked: root.open("search")
        }
        Action {
            id: trigger
            height: parent.height
            width: 32
            centered: true
            text: root.titleText
            symbol: Qt.resolvedUrl("switches.svg")
            iconSize: 20
            property bool wasOpen: false
            onPressed: wasOpen = root.expanded
            onClicked: root.expanded = !wasOpen
            surface: root.expanded ? root.glass : "transparent"
        }
    }
    fullRepresentation: ColumnLayout {
        id: board
        Layout.minimumWidth: 340
        Layout.preferredWidth: 362
        Layout.minimumHeight: implicitHeight
        Layout.preferredHeight: implicitHeight
        spacing: 9
        RowLayout {
            Layout.fillWidth: true
            Layout.preferredHeight: 32
            Text {
                Layout.fillWidth: true
                Layout.leftMargin: 5
                color: root.ink
                text: errorTimer.running ? root.tr("Action unavailable", "Action indisponible") : root.titleText
                font.pixelSize: 17
                font.weight: Font.DemiBold
            }
            Mini { symbol: Qt.resolvedUrl("settings.svg"); text: root.tr("Settings", "Réglages"); onClicked: root.open("settings") }
            Mini { symbol: "system-lock-screen"; text: root.tr("Lock", "Verrouiller"); onClicked: root.open("lock") }
        }
        RowLayout {
            Layout.fillWidth: true
            Layout.preferredHeight: 150
            spacing: 9
            Card {
                Layout.preferredWidth: 181
                Layout.fillHeight: true
                ColumnLayout {
                    anchors.fill: parent
                    anchors.margins: 7
                    spacing: 1
                    RowLayout {
                        spacing: 0
                        Layout.fillHeight: true
                        Action {
                            Layout.fillWidth: true
                            Layout.fillHeight: true
                            text: commands.radios.wifi === null ? root.tr("Network","Réseau") : "Wi-Fi"
                            detail: commands.radios.connected || commands.radios.wired ? root.tr("Connected","Connecté")
                                    : commands.radios.wifi === null ? root.tr("Offline","Hors ligne") : commands.radios.wifi ? root.onText : root.off
                            symbol: commands.radios.wifi === null ? Qt.resolvedUrl("network.svg") : "network-wireless"
                            circle: commands.radios.wifi || commands.radios.wired ? "#1688f6" : root.glass
                            tint: commands.radios.wifi || commands.radios.wired ? "white" : root.ink
                            onClicked: commands.radios.wifi === null ? root.open("network")
                                        : commands.refresh(commands.radios.wifi ? "wifi-off" : "wifi-on")
                        }
                        Mini { symbol: "go-next"; iconSize: 14; text: root.tr("Connections","Connexions"); onClicked: root.open("network") }
                    }
                    RowLayout {
                        spacing: 0
                        Layout.fillHeight: true
                        Action {
                            Layout.fillWidth: true
                            Layout.fillHeight: true
                            text: "Bluetooth"
                            detail: commands.radios.bluetooth === null ? root.tr("No adapter","Sans adaptateur") : commands.radios.bluetooth ? root.onText : root.off
                            symbol: Qt.resolvedUrl("bluetooth.svg")
                            circle: commands.radios.bluetooth ? "#1688f6" : root.glass
                            tint: commands.radios.bluetooth ? "white" : root.ink
                            onClicked: commands.radios.bluetooth === null ? root.open("bluetooth")
                                        : commands.refresh(commands.radios.bluetooth ? "bt-off" : "bt-on")
                        }
                        Mini { symbol: "go-next"; iconSize: 14; text: root.tr("Devices","Appareils"); onClicked: root.open("bluetooth") }
                    }
                    Action {
                        Layout.fillHeight: true
                        Layout.fillWidth: true
                        text: root.tr("Appearance","Apparence")
                        detail: root.dark ? root.tr("Dark","Sombre") : root.tr("Light","Clair")
                        circle: "#7161df"
                        symbol: Qt.resolvedUrl("appearance.svg")
                        tint: "white"
                        onClicked: root.open("appearance")
                    }
                }
            }
            ColumnLayout {
                Layout.fillWidth: true
                Layout.preferredWidth: 166
                Layout.fillHeight: true
                spacing: 9
                Action {
                    Layout.fillWidth: true
                    Layout.fillHeight: true
                    Layout.preferredHeight: 68
                    leftPadding: 6
                    rounding: 19
                    surface: root.glass
                    text: root.tr("Focus","Concentration")
                    detail: root.focused ? root.tr("Until ","Jusqu’à ") + Qt.formatTime(notifications.notificationsInhibitedUntil, "HH:mm")
                                         : root.tr("Quiet for 1 hour","Silence pendant 1 h")
                    circle: root.focused ? "#8158e5" : root.glass
                    tint: root.focused ? "white" : root.ink
                    symbol: Qt.resolvedUrl("focus.svg")
                    onClicked: root.toggleFocus()
                }
                RowLayout {
                    spacing: 8
                    Layout.fillWidth: true
                    Layout.preferredHeight: 73
                    Quick { symbol: Qt.resolvedUrl("overview.svg"); text: root.tr("Overview","Aperçu"); onClicked: root.open("overview") }
                    Quick { symbol: Qt.resolvedUrl("capture.svg"); text: root.tr("Capture","Capture"); onClicked: root.open("capture") }
                }
            }
        }
        Repeater {
            model: light.displays
            delegate: Card {
                id: screenItem
                required property string displayName
                required property string label
                required property int brightness
                required property int maxBrightness
                required property int index
                visible: index === 0
                Layout.preferredHeight: 68
                ColumnLayout {
                    anchors.fill: parent
                    anchors.margins: 10
                    spacing: 0
                    Text { text: root.tr("Brightness","Luminosité"); color: root.ink; font.pixelSize: 13; font.weight: Font.DemiBold }
                    RowLayout {
                        Mini { symbol: Qt.resolvedUrl("brightness.svg"); text: root.tr("Displays","Écrans"); onClicked: root.open("display") }
                        GlassSlider {
                            Layout.fillWidth: true
                            Accessible.name: screenItem.label
                            from: Math.max(1, screenItem.maxBrightness * .02)
                            to: Math.max(1, screenItem.maxBrightness)
                            value: screenItem.brightness
                            onMoved: light.setBrightness(screenItem.displayName, Math.round(value))
                        }
                    }
                }
            }
        }
        Action {
            Layout.fillWidth: true
            Layout.preferredHeight: 48
            surface: root.glass
            leftPadding: 7
            visible: !light.isBrightnessAvailable
            symbol: "video-display"
            text: root.tr("Displays","Écrans")
            detail: root.tr("Resolution and scaling","Résolution et mise à l’échelle")
            onClicked: root.open("display")
        }
        Card {
            Layout.preferredHeight: 76
            ColumnLayout {
                anchors.fill: parent
                anchors.margins: 11
                spacing: 1
                RowLayout {
                    Text { Layout.fillWidth: true; text: root.tr("Sound","Son"); color: root.ink; font.pixelSize: 13; font.weight: Font.DemiBold }
                    Text {
                        color: root.quiet
                        font.pixelSize: 12
                        text: !root.audioReady ? root.tr("No output","Sans sortie")
                              : root.sink.muted ? root.tr("Muted","Muet") : Math.round(root.sink.volume * 100 / 65536) + "%"
                    }
                }
                RowLayout {
                    spacing: 8
                    Mini {
                        enabled: root.audioReady
                        symbol: !root.audioReady || root.sink.muted ? "audio-volume-muted" : "audio-volume-high"
                        text: root.tr("Mute or unmute","Activer ou couper le son")
                        onClicked: root.sink.muted = !root.sink.muted
                    }
                    GlassSlider {
                        Layout.fillWidth: true
                        Accessible.name: root.tr("Volume","Volume")
                        enabled: root.audioReady && root.sink.volumeWritable
                        from: 0
                        to: 65536
                        value: root.audioReady ? root.sink.volume : 0
                        onMoved: { root.sink.volume = Math.round(value); root.sink.muted = value === 0 }
                    }
                    Mini { symbol: "go-next"; iconSize: 15; text: root.tr("Audio settings","Réglages audio"); onClicked: root.open("audio") }
                }
            }
        }
        Card {
            Layout.preferredHeight: 62
            RowLayout {
                anchors.fill: parent
                anchors.margins: 10
                spacing: 3
                Rectangle {
                    width: 38
                    height: 38
                    radius: 11
                    gradient: Gradient {
                        GradientStop { position: 0; color: "#ff7093" }
                        GradientStop { position: 1; color: "#d32860" }
                    }
                    Kirigami.Icon { anchors.centerIn: parent; width: 22; height: width; color: "white"; isMask: true; source: "audio-x-generic" }
                }
                ColumnLayout {
                    Layout.leftMargin: 6
                    Layout.fillWidth: true
                    spacing: 1
                    Text {
                        Layout.fillWidth: true
                        text: root.player?.track || root.player?.identity || root.tr("Not playing","Aucune lecture")
                        font.pixelSize: 13; font.weight: Font.DemiBold; color: root.ink; elide: Text.ElideRight
                        textFormat: Text.PlainText
                    }
                    Text {
                        Layout.fillWidth: true
                        text: root.player?.artist || ""
                        visible: !!text
                        font.pixelSize: 11; color: root.quiet; elide: Text.ElideRight
                        textFormat: Text.PlainText
                    }
                }
                Mini { symbol: "media-skip-backward"; text: root.tr("Previous","Précédent"); enabled: root.player?.canGoPrevious ?? false; onClicked: root.player.Previous() }
                Mini {
                    readonly property bool playing: root.player?.playbackStatus === Media.PlaybackStatus.Playing
                    symbol: playing ? "media-playback-pause" : "media-playback-start"
                    text: playing ? "Pause" : root.tr("Play","Lire")
                    enabled: (playing ? root.player?.canPause : root.player?.canPlay) ?? false
                    onClicked: playing ? root.player.Pause() : root.player.Play()
                }
                Mini { symbol: "media-skip-forward"; text: root.tr("Next","Suivant"); enabled: root.player?.canGoNext ?? false; onClicked: root.player.Next() }
            }
        }
    }
}
