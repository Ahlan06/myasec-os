import QtQuick
import QtQuick.Controls.Basic

Button {
    id: button
    required property QtObject theme
    property bool highlight: false
    property bool filled: false
    property bool link: false
    font.family: theme.family
    font.pixelSize: 14
    font.weight: Font.Medium
    leftPadding: 17; rightPadding: 17
    implicitHeight: 36
    opacity: enabled ? 1 : 0.48
    contentItem: Text {
        text: button.text; font: button.font
        color: button.highlight ? "white" : button.link ? button.theme.accent : button.theme.ink
        horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter
    }
    background: Rectangle {
        radius: height / 2
        color: button.highlight ? (button.down ? "#0055b4" : button.hovered ? "#0075ea" : button.theme.action)
             : button.hovered || button.down ? button.theme.hairline
             : button.filled ? button.theme.surface : "transparent"
        border.width: button.visualFocus ? 2 : 0; border.color: button.theme.accent
        Behavior on color { ColorAnimation { duration: button.theme.quick } }
    }
}
