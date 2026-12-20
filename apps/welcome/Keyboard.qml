import QtQuick

Rectangle {
    id: board
    required property bool azerty
    property real keyWidth: width / 11.6
    height: keyWidth * 4.06
    radius: 12; border.color: "#b8c2ce"
    gradient: Gradient {
        GradientStop { position: 0; color: "#e5ebf4" }
        GradientStop { position: 1; color: "#b8c4d2" }
    }
    Column {
        anchors.centerIn: parent; spacing: board.keyWidth * 0.13
        Repeater {
            model: board.azerty ? ["AZERTYUIOP", "QSDFGHJKLM", "WXCVBN,;:!", " "]
                                : ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM,.", " "]
            Row {
                id: row
                required property string modelData
                anchors.horizontalCenter: parent.horizontalCenter
                spacing: board.keyWidth * 0.11
                Repeater {
                    model: row.modelData.split("")
                    Rectangle {
                        required property string modelData
                        width: board.keyWidth * (modelData === " " ? 5 : 0.96)
                        height: board.keyWidth * 0.77; radius: 4; color: "white"
                        border.color: "#24002050"
                        Text { anchors.centerIn: parent; text: parent.modelData; font.pixelSize: 11; color: "#333e4b" }
                    }
                }
            }
        }
    }
}
