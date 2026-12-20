import QtQuick

Rectangle {
    id: box
    required property QtObject theme
    required property var rows
    property int rowHeight: 36
    anchors.horizontalCenter: parent.horizontalCenter
    width: Math.min(parent.width, 535); height: review.height + 10
    radius: 15; color: "#ffffff"; border.color: theme.contrast ? "#656565" : theme.hairline
    Column {
        id: review; anchors.centerIn: parent; width: parent.width - 36
        Repeater {
            model: box.rows
            Item {
                required property int index
                required property var modelData
                width: parent.width; height: Math.max(box.rowHeight, value.implicitHeight + 9)
                Rectangle { width: parent.width; height: 1; color: box.theme.hairline; visible: parent.index > 0 }
                Text {
                    anchors.verticalCenter: parent.verticalCenter
                    text: parent.modelData[0]; font.pixelSize: 13 + box.theme.zoom; color: box.theme.secondary
                }
                Text {
                    id: value; anchors.right: parent.right; anchors.verticalCenter: parent.verticalCenter
                    text: parent.modelData[1]; textFormat: Text.PlainText
                    width: parent.width - 148; wrapMode: Text.Wrap
                    horizontalAlignment: Text.AlignRight; font.weight: Font.Medium
                    font.pixelSize: 13 + box.theme.zoom; color: box.theme.ink
                }
            }
        }
    }
}
