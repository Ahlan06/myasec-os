import QtQuick
import QtQuick.Controls.Basic

TextField {
    id: field
    required property QtObject theme
    anchors.horizontalCenter: parent.horizontalCenter
    width: Math.min(440, parent.width); height: 40
    leftPadding: 14; rightPadding: 14
    font.family: theme.family; font.pixelSize: 14 + theme.zoom
    color: theme.ink; placeholderTextColor: theme.secondary
    selectByMouse: true; maximumLength: 96
    inputMethodHints: Qt.ImhNoPredictiveText | Qt.ImhSensitiveData
    Accessible.name: placeholderText
    background: Rectangle {
        color: "white"; radius: 11; border.width: field.activeFocus ? 2 : 1
        border.color: field.activeFocus ? field.theme.action : field.theme.contrast ? field.theme.ink : "#bac8d7"
    }
}
