import QtQuick
import QtQuick.Controls.Basic

AbstractButton {
    id: control
    required property QtObject theme
    required property bool selected
    property string detail: ""
    property url artwork: ""
    property bool multiple: false
    implicitHeight: 55
    Accessible.role: multiple ? Accessible.CheckBox : Accessible.RadioButton
    Accessible.name: text
    Accessible.checked: selected
    background: Rectangle {
        radius: 13
        color: control.selected ? "#e5f1ff" : control.hovered ? "#f0f3f7" : "#fcffffff"
        border.width: control.visualFocus ? 2 : 1
        border.color: control.visualFocus ? "#006bd6" : control.theme.contrast ? control.theme.ink : control.selected ? "#70b4ff" : "#1d17223c"
        Behavior on color { ColorAnimation { duration: control.theme.quick } }
    }
    contentItem: Item {
        Image {
            id: illustration
            source: control.artwork
            visible: source.toString().length > 0
            width: control.height > 64 ? 42 : 34; height: width
            anchors.left: parent.left; anchors.leftMargin: 14; anchors.verticalCenter: parent.verticalCenter
        }
        Column {
            anchors.left: parent.left; anchors.leftMargin: illustration.visible ? illustration.width + 28 : 17
            anchors.right: check.left; anchors.rightMargin: 9
            anchors.verticalCenter: parent.verticalCenter; spacing: 2
            Text {
                width: parent.width; text: control.text; color: control.theme.ink
                font.pixelSize: 15 + control.theme.zoom; font.weight: Font.Medium; elide: Text.ElideRight
            }
            Text {
                visible: text.length > 0; width: parent.width; text: control.detail
                color: control.theme.secondary; font.pixelSize: 12 + control.theme.zoom; elide: Text.ElideRight
            }
        }
        Rectangle {
            id: check
            anchors.right: parent.right; anchors.rightMargin: 17; anchors.verticalCenter: parent.verticalCenter
            height: 19; width: 19; radius: control.multiple ? 5 : 10
            color: control.selected ? control.theme.action : "transparent"
            border.width: control.selected ? 0 : 1; border.color: "#bfc3cc"
            Image { anchors.centerIn: parent; source: "Check.svg"; width: 13; height: 13; visible: control.selected }
        }
    }
}
