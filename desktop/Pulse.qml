import QtQuick
import QtQuick.Layouts
import org.kde.plasma.plasmoid
import org.kde.plasma.core as PlasmaCore
import org.kde.kirigami as Kirigami
import org.kde.ksysguard.sensors as Sensors

PlasmoidItem {
    id: root
    Plasmoid.backgroundHints: PlasmaCore.Types.NoBackground
    preferredRepresentation: fullRepresentation
    readonly property bool dark: Kirigami.Theme.backgroundColor.hslLightness < 0.5
    readonly property color ink: dark ? "#f7f6ff" : "#1d2131"
    readonly property color accent: Kirigami.Theme.highlightColor
    fullRepresentation: Rectangle {
        id: card
        Layout.minimumWidth: 216
        Layout.minimumHeight: 140
        Layout.preferredWidth: 280
        Layout.preferredHeight: 164
        radius: 22
        border.width: 1
        border.color: "#78ffffff"
        gradient: Gradient {
            GradientStop { position: 0; color: root.dark ? "#dc292842" : "#eaffffff" }
            GradientStop { position: 1; color: root.dark ? "#c3111123" : "#cbeef1fa" }
        }
        property date now: new Date()
        Timer {
            interval: 15000
            running: card.visible
            repeat: true
            onTriggered: card.now = new Date()
        }
        ColumnLayout {
            anchors.fill: parent
            anchors.margins: 16
            spacing: 6
            RowLayout {
                Layout.fillWidth: true
                Text { text: Qt.formatTime(card.now, "HH:mm"); color: root.ink; font.pixelSize: 30; font.weight: Font.DemiBold }
                Item { Layout.fillWidth: true }
                Text { text: Qt.formatDate(card.now, "ddd d MMM"); color: root.ink; opacity: 0.86; font.pixelSize: 14 }
            }
            Rectangle { Layout.fillWidth: true; height: 1; color: root.ink; opacity: 0.18 }
            Repeater {
                model: ["cpu/all/usage", "memory/physical/usedPercent"]
                delegate: RowLayout {
                    required property int index
                    required property string modelData
                    id: row
                    Layout.fillWidth: true
                    spacing: 10
                    Sensors.Sensor {
                        id: sensor
                        sensorId: card.visible ? row.modelData : ""
                        updateRateLimit: 3000
                    }
                    readonly property real percent: sensor.value == null ? -1 : Number(sensor.value)
                    Text { text: row.index ? "RAM" : "CPU"; color: root.ink; font.weight: Font.DemiBold; Layout.preferredWidth: 38 }
                    Rectangle {
                        Layout.fillWidth: true
                        height: 6; radius: 3
                        color: root.dark ? "#46ffffff" : "#26111232"
                        Rectangle {
                            height: parent.height; radius: 3
                            width: parent.width * Math.min(1, Math.max(0, row.percent / 100))
                            color: row.index ? (root.dark ? "#58d2ee" : "#128a99") : root.accent
                        }
                    }
                    Text {
                        Layout.preferredWidth: 50
                        horizontalAlignment: Text.AlignRight
                        color: root.ink
                        text: row.percent >= 0 ? Math.round(row.percent) + " %" : "—"
                    }
                }
            }
        }
    }
}
