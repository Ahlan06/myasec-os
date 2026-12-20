import QtQuick
import QtQuick.Layouts
import org.kde.plasma.plasmoid
import org.kde.plasma.clock as PlasmaClock
import org.kde.plasma.core as PlasmaCore
import org.kde.kirigami as Kirigami
import org.kde.ksysguard.sensors as Sensors

PlasmoidItem {
    id: root
    Plasmoid.backgroundHints: PlasmaCore.Types.NoBackground
    preferredRepresentation: fullRepresentation
    readonly property bool dark: Kirigami.Theme.backgroundColor.hslLightness < 0.5
    readonly property color ink: dark ? "white" : "#182337"
    readonly property color secondary: dark ? "#cbd8e6" : "#425267"
    readonly property color accent: Kirigami.Theme.highlightColor

    fullRepresentation: Rectangle {
        id: pulse
        Layout.minimumWidth: 276
        Layout.minimumHeight: 98
        Layout.preferredWidth: 298
        Layout.preferredHeight: 104
        radius: 22
        border.color: root.dark ? "#40ffffff" : "#c0ffffff"
        gradient: Gradient {
            GradientStop { position: 0; color: root.dark ? "#bd2c3643" : "#edffffff" }
            GradientStop { position: 1; color: root.dark ? "#cc141c27" : "#deeaf1f9" }
        }
        PlasmaClock.Clock { id: systemTime; trackSeconds: false }
        RowLayout {
            anchors.fill: parent
            anchors.leftMargin: 15; anchors.rightMargin: 13
            spacing: 10
            Column {
                Layout.fillWidth: true
                Layout.preferredWidth: 100
                Layout.alignment: Qt.AlignVCenter
                spacing: 3
                Text {
                    width: parent.width
                    text: systemTime.dateTime.toLocaleDateString(Qt.locale(), "dddd")
                    color: root.accent; font.capitalization: Font.Capitalize
                    font.pixelSize: 14; font.weight: Font.DemiBold
                    minimumPixelSize: 11; fontSizeMode: Text.HorizontalFit
                }
                Text {
                    width: parent.width
                    text: systemTime.dateTime.toLocaleDateString(Qt.locale(), "d MMM")
                    color: root.ink; font.weight: Font.DemiBold
                    font.pixelSize: 25; font.letterSpacing: -0.8
                    minimumPixelSize: 17; fontSizeMode: Text.HorizontalFit
                }
            }
            Rectangle {
                Layout.preferredHeight: 54; Layout.preferredWidth: 1
                color: root.dark ? "#30ffffff" : "#21172b40"
            }
            Repeater {
                model: ["cpu/all/usage", "memory/physical/usedPercent"]
                delegate: Column {
                    id: metric
                    required property int index
                    required property string modelData
                    Layout.alignment: Qt.AlignVCenter
                    Layout.preferredWidth: 57
                    spacing: 4
                    readonly property real percent: sensor.value == null ? -1 : Number(sensor.value)
                    readonly property color tint: index ? (root.dark ? "#53dacf" : "#007a79") : root.accent
                    Sensors.Sensor {
                        id: sensor
                        sensorId: pulse.visible ? metric.modelData : ""
                        updateRateLimit: 3000
                    }
                    Item {
                        anchors.horizontalCenter: parent.horizontalCenter
                        width: 52; height: width
                        Canvas {
                            anchors.fill: parent
                            property real level: metric.percent
                            property color tint: metric.tint
                            onLevelChanged: requestPaint()
                            onTintChanged: requestPaint()
                            onPaint: {
                                const ctx = getContext("2d")
                                ctx.clearRect(0, 0, width, height)
                                const c = width / 2
                                ctx.lineWidth = 4
                                ctx.lineCap = "round"
                                ctx.strokeStyle = tint
                                ctx.globalAlpha = 0.22
                                ctx.beginPath()
                                ctx.arc(c, c, c - 3, 0, 2 * Math.PI)
                                ctx.stroke()
                                ctx.globalAlpha = 1
                                if (level > 0) {
                                    ctx.beginPath()
                                    ctx.arc(c, c, c - 3, -Math.PI / 2, (Math.min(100, level) / 50 - 0.5) * Math.PI)
                                    ctx.stroke()
                                }
                            }
                        }
                        Text {
                            anchors.centerIn: parent
                            text: metric.percent >= 0 ? Math.round(metric.percent) + "%" : "—"
                            color: root.ink; font.pixelSize: 13; font.weight: Font.DemiBold
                        }
                    }
                    Text {
                        anchors.horizontalCenter: parent.horizontalCenter
                        text: metric.index ? "RAM" : "CPU"
                        color: root.secondary; font.pixelSize: 11; font.weight: Font.DemiBold
                    }
                }
            }
        }
    }
}
