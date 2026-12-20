import QtQuick
import calamares.slideshow 1.0
import "file:///usr/share/myasec/ui" as UI

Presentation {
    Slide {
        Rectangle {
            anchors.fill: parent; color: "#09090c"
            Column {
                id: titleGroup
                anchors.horizontalCenter: parent.horizontalCenter
                y: parent.height * 0.07; spacing: 4
                Text {
                    anchors.horizontalCenter: parent.horizontalCenter
                    text: "Myasec OS"; color: "#f5f5f7"
                    font.family: "Inter"; font.pixelSize: Math.min(42, parent.parent.height * 0.105)
                    font.weight: Font.DemiBold; font.letterSpacing: -1.5
                }
                Text {
                    anchors.horizontalCenter: parent.horizontalCenter
                    text: "0.5.1 Alpha   ·   KDE Plasma 6"; color: "#b1b1ba"
                    font.family: "Inter"; font.pixelSize: Math.min(16, parent.parent.height * 0.05)
                }
            }
            UI.Showcase {
                anchors.top: titleGroup.bottom; anchors.bottom: parent.bottom
                anchors.bottomMargin: parent.height * 0.05; anchors.horizontalCenter: parent.horizontalCenter
                width: parent.width * 0.9; screens: "file:///usr/share/myasec/tour/screens/"
            }
        }
    }
}
