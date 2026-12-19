import QtQuick

Item {
    id: scene
    required property url screens
    property bool animate: false
    property real reveal: animate ? 0 : 1
    readonly property bool ready: left.ready && center.ready && right.ready
    readonly property real span: Math.min(width, height * 2.45)
    Component.onCompleted: if (animate) entrance.start()
    NumberAnimation {
        id: entrance; target: scene; property: "reveal"; from: 0; to: 1
        duration: 760; easing.type: Easing.OutCubic
    }
    Image {
        anchors.centerIn: parent
        width: scene.span * 1.15; height: scene.span * 0.54
        source: "Halo.svg"; opacity: 0.4 + 0.6 * scene.reveal
    }
    component Side: DisplayFrame {
        required property int side
        width: Math.round(scene.span * 0.454)
        anchors.centerIn: parent
        anchors.horizontalCenterOffset: side * Math.round(scene.span * (0.12 + 0.147 * scene.reveal))
        opacity: 0.92 * scene.reveal
        Rectangle { anchors.fill: parent; radius: parent.inset * 1.65; color: "#24040811" }
    }
    Side { id: left; side: -1; source: scene.screens + "Azur.png" }
    Side { id: right; side: 1; source: scene.screens + "Aurore.png" }
    DisplayFrame {
        id: center
        anchors.centerIn: parent; width: Math.round(scene.span * 0.586)
        anchors.verticalCenterOffset: Math.round(18 * (1 - scene.reveal))
        source: scene.screens + "Eclipse.png"
    }
}
