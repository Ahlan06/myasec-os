import QtQuick
import QtQuick.Controls.Basic
import QtQuick.Layouts

ApplicationWindow {
    id: win
    required property QtObject backend
    required property bool live
    required property bool french
    required property var groups
    property var status: backend.refresh()
    property int page: 0
    required property bool dark
    readonly property color ink: dark ? "#f5f4fc" : "#1b2034"
    readonly property color dim: dark ? "#b6b8cf" : "#55627a"
    readonly property color line: dark ? "#20ffffff" : "#170f2149"
    readonly property color accent: dark ? "#baa7ff" : "#5c47bc"
    readonly property var labels: ({
        cyber: tr2("Cybersecurity", "Cybersécurité"), blue: "Blue Team",
        devops: "DevOps", cloud: "Cloud Engineer", devsecops: "DevSecOps",
        developer: tr2("Developer", "Développement"), lab: "Home Lab"
    })
    readonly property var tabs: [tr2("Quick access", "Accès rapide"), tr2("Included", "Inclus"), tr2("Profiles", "Profils")]
    function tr2(en, fr) { return french ? fr : en }
    visible: true
    width: 850; height: 548; minimumWidth: 720; minimumHeight: 470
    title: "Myasec Toolbox"
    color: dark ? "#191a26" : "#f4f5fb"
    font.family: "Inter"
    onActiveChanged: if (active && backend) status = backend.refresh()

    component Caption: Text {
        color: win.dim
        font.pixelSize: 13
        wrapMode: Text.Wrap
    }

    component Pill: Button {
        id: pill
        property bool highlight: false
        font.pixelSize: 13
        font.weight: Font.DemiBold
        leftPadding: 16; rightPadding: 16
        implicitHeight: 34
        opacity: enabled ? 1 : 0.45
        contentItem: Text {
            text: pill.text; font: pill.font
            color: pill.highlight ? "white" : win.ink
            horizontalAlignment: Text.AlignHCenter; verticalAlignment: Text.AlignVCenter
        }
        background: Rectangle {
            radius: 11
            color: pill.highlight ? (pill.hovered ? "#7a62e5" : "#6551cf") : pill.hovered ? win.line : "transparent"
            border.width: pill.visualFocus ? 2 : 0; border.color: win.accent
        }
    }

    ColumnLayout {
        anchors.fill: parent; anchors.margins: 24; spacing: 16
        RowLayout {
            spacing: 10
            Rectangle {
                implicitWidth: 40; implicitHeight: 40; radius: 13
                gradient: Gradient { GradientStop { position: 0; color: "#a891ff" } GradientStop { position: 1; color: "#5643cb" } }
                Text { anchors.centerIn: parent; text: ">_"; color: "white"; font.pixelSize: 19; font.bold: true }
            }
            ColumnLayout {
                spacing: 1
                Text { text: "Myasec Toolbox"; color: win.ink; font.pixelSize: 20; font.weight: Font.DemiBold }
                Caption { text: "0.4 Alpha   ·   " + (win.live ? "Live" : win.tr2("Installed", "Sur disque")) }
            }
            Item { Layout.fillWidth: true }
            Row {
                spacing: 3
                Repeater {
                    model: win.tabs
                    Pill {
                        required property int index
                        required property string modelData
                        text: modelData; highlight: index === win.page
                        onClicked: win.page = index
                    }
                }
            }
        }
        Rectangle { Layout.fillWidth: true; implicitHeight: 1; color: win.line }
        StackLayout {
            currentIndex: win.page; Layout.fillHeight: true; Layout.fillWidth: true
            ColumnLayout {
                spacing: 14
                Caption {
                    text: win.tr2("Open a workspace or check a local client. No cloud sign-in required.",
                                  "Ouvrez un outil ou vérifiez un client local. Aucun compte cloud requis.")
                    Layout.fillWidth: true
                }
                GridLayout {
                    columns: 2; columnSpacing: 14; rowSpacing: 14
                    Layout.fillHeight: true; Layout.fillWidth: true
                    Repeater {
                        model: [
                            [win.tr2("Cybersecurity", "Cybersécurité"), "#38bfb0", "01", ["Wireshark", "KeePassXC", "Remmina"],
                             win.tr2("Wireshark opens a sample capture.", "Wireshark ouvre une capture d’exemple.")],
                            ["DevOps", "#9d86ff", "02", ["Docker", "Kubernetes", "OpenTofu"],
                             win.tr2("Check Compose, kubectl and OpenTofu.", "Vérifiez Compose, kubectl et OpenTofu.")],
                            ["Cloud", "#50a8f4", "03", ["AWS CLI", "Azure CLI", "Google Cloud"],
                             win.tr2("Display the installed CLI versions.", "Affichez les versions des clients installés.")],
                            [win.tr2("Workspace", "Espace de travail"), "#ed9864", "04", ["Konsole", "Kate", "btop"],
                             win.tr2("Terminal, text editor and system monitor.", "Terminal, éditeur et suivi des ressources.")]
                        ]
                        Rectangle {
                            id: card
                            required property var modelData
                            Layout.fillWidth: true; Layout.fillHeight: true
                            Layout.preferredWidth: 350; Layout.preferredHeight: 165
                            radius: 19; border.color: win.line
                            gradient: Gradient {
                                orientation: Gradient.Horizontal
                                GradientStop { position: 0; color: Qt.tint(win.color, Qt.alpha(card.modelData[1], win.dark ? 0.15 : 0.10)) }
                                GradientStop { position: 1; color: win.dark ? "#252634" : "#ffffff" }
                            }
                            ColumnLayout {
                                anchors.fill: parent; anchors.margins: 18; spacing: 6
                                RowLayout {
                                    Text { text: card.modelData[0]; font.pixelSize: 19; font.weight: Font.DemiBold; color: win.ink }
                                    Item { Layout.fillWidth: true }
                                    Text { text: card.modelData[2]; font.pixelSize: 15; font.bold: true; color: win.dark ? card.modelData[1] : Qt.darker(card.modelData[1], 1.65) }
                                }
                                Caption { text: card.modelData[4]; Layout.fillWidth: true }
                                Item { Layout.fillHeight: true }
                                Flow {
                                    Layout.fillWidth: true; Layout.preferredHeight: childrenRect.height; spacing: 6
                                    Repeater {
                                        model: card.modelData[3]
                                        Pill {
                                            required property string modelData
                                            text: modelData; font.pixelSize: 12; leftPadding: 11; rightPadding: 11
                                            background: Rectangle {
                                                radius: 10; border.color: parent.visualFocus ? win.accent : win.line
                                                color: parent.hovered ? Qt.alpha(card.modelData[1], 0.36) : win.line
                                            }
                                            onClicked: win.backend.launch(modelData)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
            Repeater {
                model: ["base", "profiles"]
                ColumnLayout {
                    id: listing
                    required property string modelData
                    readonly property bool profiles: modelData === "profiles"
                    spacing: 10
                    Caption {
                        Layout.fillWidth: true
                        text: !listing.profiles ? win.tr2("Offline packages on the ISO and the installed system", "Paquets hors ligne sur l’ISO et le système installé") :
                              win.live ? win.tr2("Preview only. Install profiles after booting from disk.", "Aperçu. Installez les profils après le démarrage sur disque.") :
                              win.tr2("Selections are saved. Review the system update and download in Konsole.", "Sélection enregistrée. Vérifiez la mise à jour et les téléchargements dans Konsole.")
                    }
                    ListView {
                        id: list
                        Layout.fillWidth: true; Layout.fillHeight: true; clip: true; spacing: 5
                        ScrollBar.vertical: ScrollBar {}
                        model: Object.keys(win.groups[listing.modelData])
                        delegate: ItemDelegate {
                            id: profile
                            required property string modelData
                            readonly property bool chosen: win.status.selected.includes(modelData)
                            readonly property bool done: win.status.complete.includes(modelData)
                            enabled: listing.profiles && !done
                            width: list.width - 14; padding: 11
                            background: Rectangle {
                                radius: 12; border.color: profile.visualFocus ? win.accent : win.line
                                color: profile.hovered || (listing.profiles && profile.chosen) ? win.line : "transparent"
                            }
                            contentItem: RowLayout {
                                spacing: 14
                                Rectangle {
                                    visible: listing.profiles
                                    implicitHeight: 21; implicitWidth: 21; radius: 6
                                    color: profile.done || profile.chosen ? "#6452cc" : "transparent"
                                    border.color: win.dim
                                    Text { anchors.centerIn: parent; text: profile.done || profile.chosen ? "✓" : ""; color: "white" }
                                }
                                Text { Layout.preferredWidth: 135; text: win.labels[profile.modelData]; color: win.ink; font.pixelSize: 14; font.weight: Font.DemiBold }
                                Caption { Layout.fillWidth: true; text: win.groups[listing.modelData][profile.modelData].join("   ·   ") }
                            }
                            onClicked: win.status = win.backend.toggle(modelData)
                        }
                    }
                    RowLayout {
                        visible: listing.profiles
                        Caption {
                            Layout.fillWidth: true
                            text: win.tr2("Selected packages only, excluding dependencies and updates", "Paquets sélectionnés hors dépendances et mises à jour") +
                                  "\n" + win.status.missing.length + win.tr2(" packages  ·  ~", " paquets  ·  ~") + win.status.sizes[0] +
                                  win.tr2(" MiB download  ·  ~", " Mio à télécharger  ·  ~") + win.status.sizes[1] + win.tr2(" MiB installed", " Mio sur disque")
                        }
                        Pill {
                            text: win.tr2("Review in Konsole", "Vérifier dans Konsole")
                            highlight: true; enabled: !win.live && win.status.missing.length > 0
                            onClicked: win.backend.install()
                        }
                    }
                }
            }
        }
    }
}
