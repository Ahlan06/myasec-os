import QtQuick
import calamares.slideshow 1.0

Presentation {
    Slide {
        Image {
            anchors.fill: parent
            source: "eclipse.png"
            fillMode: Image.PreserveAspectCrop
            clip: true
        }
        Rectangle { anchors.fill: parent; color: "#52071332" }
        Column {
            anchors.centerIn: parent
            spacing: 12
            Image { anchors.horizontalCenter: parent.horizontalCenter; source: "mark.svg"; width: 74; height: 74 }
            Text { anchors.horizontalCenter: parent.horizontalCenter; text: "Myasec OS"; color: "white"; font.pixelSize: 32; font.weight: Font.DemiBold }
            Text { anchors.horizontalCenter: parent.horizontalCenter; text: "0.3.6 Alpha   ·   KDE Plasma 6"; color: "#e8e4ff"; font.pixelSize: 16 }
        }
    }
}
