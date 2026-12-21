// SPDX-License-Identifier: GPL-3.0-only
// Name of the active application, shown in bold before its menus.
pragma ComponentBehavior: Bound
import QtQuick
import QtQuick.Layouts
import org.kde.plasma.plasmoid
import org.kde.plasma.components as PC
import org.kde.kirigami as Kirigami
import org.kde.taskmanager as TaskManager

PlasmoidItem {
    id: root
    property string appName: ""
    preferredRepresentation: fullRepresentation
    Plasmoid.constraintHints: Plasmoid.CanFillArea

    TaskManager.TasksModel { id: tasks; groupMode: TaskManager.TasksModel.GroupDisabled }
    Instantiator {
        model: tasks
        delegate: QtObject {
            required property var model
            readonly property string active: model.IsActive ? (model.AppName || model.display || "") : ""
            onActiveChanged: if (active) root.appName = active
            Component.onCompleted: if (active) root.appName = active
        }
        onObjectRemoved: if (!tasks.activeTask.valid) root.appName = ""
    }
    Connections {
        target: tasks
        function onActiveTaskChanged() { if (!tasks.activeTask.valid) root.appName = "" }
    }

    fullRepresentation: PC.Label {
        text: root.appName || "Myasec OS"
        textFormat: Text.PlainText
        font.weight: Font.Bold
        leftPadding: Kirigami.Units.smallSpacing
        rightPadding: Kirigami.Units.smallSpacing
        verticalAlignment: Text.AlignVCenter
        elide: Text.ElideRight
        Layout.maximumWidth: 220
        Layout.minimumWidth: implicitWidth
    }
}
