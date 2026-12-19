import QtQuick

// A metal edge and a black inset around unmodified 16:10 desktop captures.
Item {
    id: frame
    required property url source
    readonly property int inset: Math.max(4, Math.round(width * 0.014))
    implicitHeight: Math.round((width - 2 * inset) * 0.625) + 2 * inset
    readonly property bool ready: picture.status === Image.Ready
    Repeater {
        model: 9
        Rectangle {
            required property int index
            anchors.fill: parent; anchors.margins: -index * 2
            anchors.topMargin: -index
            anchors.bottomMargin: -index * 2.5
            radius: frame.inset * 1.65 + index * 2
            color: "#06000000"
        }
    }
    Rectangle {
        anchors.fill: parent; radius: frame.inset * 1.65
        gradient: Gradient {
            GradientStop { position: 0; color: "#dedee5" }
            GradientStop { position: 0.04; color: "#76767f" }
            GradientStop { position: 0.56; color: "#383840" }
            GradientStop { position: 0.98; color: "#a2a3ae" }
            GradientStop { position: 1; color: "#4b4c55" }
        }
        Rectangle {
            anchors.fill: parent; anchors.margins: Math.max(1, Math.round(frame.width / 310))
            radius: parent.radius - anchors.margins; color: "#050508"
        }
        Image {
            id: picture
            anchors.fill: parent; anchors.margins: frame.inset
            source: frame.source; fillMode: Image.PreserveAspectFit
            smooth: true; mipmap: true
        }
    }
}
