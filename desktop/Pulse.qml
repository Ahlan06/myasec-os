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
    readonly property color ink: dark ? "#f8f8ff" : "#182337"
    readonly property color accent: Kirigami.Theme.highlightColor
    readonly property color secondary: dark ? "#52e0da" : "#007d84"

    component Tile: Rectangle {
        Layout.fillHeight: true
        Layout.fillWidth: true
        Layout.preferredWidth: 150
        radius: Math.min(width, height) * 0.18
        border.color: root.dark ? "#50ffffff" : "#c0ffffff"
        gradient: Gradient {
            GradientStop { position: 0; color: root.dark ? "#d6383856" : "#f2ffffff" }
            GradientStop { position: 1; color: root.dark ? "#c419192e" : "#dceef3fc" }
        }
    }

    fullRepresentation: RowLayout {
        id: pair
        spacing: 14
        Layout.minimumWidth: 290
        Layout.minimumHeight: 140
        Layout.preferredWidth: 324
        Layout.preferredHeight: 152
        Tile {
            id: clock
            property date now: new Date()
            Timer {
                interval: 10000
                running: pair.visible
                repeat: true
                onTriggered: clock.now = new Date()
            }
            Column {
                anchors.centerIn: parent
                spacing: 3
                Text {
                    anchors.horizontalCenter: parent.horizontalCenter
                    text: Qt.formatDate(clock.now, "dddd").toUpperCase()
                    color: root.accent
                    font.pixelSize: 12
                    font.letterSpacing: 1.4
                    font.weight: Font.Bold
                }
                Text {
                    anchors.horizontalCenter: parent.horizontalCenter
                    text: Qt.formatTime(clock.now, "HH:mm")
                    color: root.ink
                    font.pixelSize: Math.min(42, clock.width * 0.265)
                    font.letterSpacing: -1.6
                    font.weight: Font.DemiBold
                }
                Text {
                    anchors.horizontalCenter: parent.horizontalCenter
                    text: Qt.formatDate(clock.now, "d MMMM")
                    color: root.ink
                    opacity: 0.84
                    font.pixelSize: 14
                    font.weight: Font.Medium
                }
            }
        }
        Tile {
            id: monitor
            Repeater {
                model: ["cpu/all/usage", "memory/physical/usedPercent"]
                delegate: Item {
                    id: metric
                    required property int index
                    required property string modelData
                    anchors.fill: parent
                    readonly property real percent: sensor.value == null ? -1 : Number(sensor.value)
                    readonly property color tint: index ? root.secondary : root.accent
                    Sensors.Sensor {
                        id: sensor
                        sensorId: pair.visible ? metric.modelData : ""
                        updateRateLimit: 3000
                    }
                    Canvas {
                        id: dial
                        width: Math.min(monitor.height - 65, monitor.width - 42)
                        height: width
                        anchors.horizontalCenter: parent.horizontalCenter
                        y: 12
                        property real level: metric.percent
                        property color tint: metric.tint
                        onLevelChanged: requestPaint()
                        onTintChanged: requestPaint()
                        onPaint: {
                            const ctx = getContext("2d")
                            ctx.clearRect(0, 0, width, height)
                            const c = width / 2
                            const radius = c - 6 - metric.index * 12
                            ctx.lineWidth = 9
                            ctx.lineCap = "round"
                            ctx.strokeStyle = tint
                            ctx.globalAlpha = 0.2
                            ctx.beginPath()
                            ctx.arc(c, c, radius, 0, 2 * Math.PI)
                            ctx.stroke()
                            ctx.globalAlpha = 1
                            if (level > 0) {
                                ctx.beginPath()
                                ctx.arc(c, c, radius, -Math.PI / 2, (Math.min(100, level) / 50 - 0.5) * Math.PI)
                                ctx.stroke()
                            }
                        }
                    }
                    Column {
                        x: (parent.width / 2) * (metric.index + 0.5) - width / 2
                        anchors.bottom: parent.bottom
                        anchors.bottomMargin: 12
                        Text {
                            anchors.horizontalCenter: parent.horizontalCenter
                            text: metric.index ? "RAM" : "CPU"
                            color: metric.tint
                            font.pixelSize: 11
                            font.weight: Font.Bold
                        }
                        Text {
                            anchors.horizontalCenter: parent.horizontalCenter
                            text: metric.percent >= 0 ? Math.round(metric.percent) + "%" : "—"
                            color: root.ink
                            font.pixelSize: 15
                            font.weight: Font.DemiBold
                        }
                    }
                }
            }
        }
    }
}
