import QtQuick
import QtQuick.Controls.Basic
import QtQuick.Layouts
import "../ui" as UI

ApplicationWindow {
    id: win
    required property QtObject backend
    required property bool french
    required property bool dark
    required property bool reduceMotion
    required property int currentTheme
    required property int packageCount
    required property int profileCount
    property int preview: Math.max(0, currentTheme)
    property bool applying: false
    property bool playing: false
    property bool finished: false
    property string problem: ""
    readonly property url screens: Qt.resolvedUrl("screens/")
    readonly property var names: ["Éclipse", "Azur", "Aurore"]
    readonly property var files: ["Eclipse", "Azur", "Aurore"]
    readonly property var chapters: [tr2("Overview", "Aperçu"), tr2("Themes", "Thèmes"),
                                    tr2("Shortcuts", "Raccourcis"), tr2("Tools", "Outils")]
    readonly property int page: pages.currentIndex
    readonly property real unit: Math.min(width / 980, height / 606, 1.4)
    function tr2(en, fr) { return french ? fr : en }
    function navigate(index) {
        playing = false
        finished = false
        pages.currentIndex = Math.max(0, Math.min(index, pages.count - 1))
        progress.stop()
        progressTarget.fraction = 0
    }
    function launch(task) {
        playing = false
        if (!backend.open(task))
            problem = tr2("Could not open the application.", "Impossible d’ouvrir l’application.")
    }
    function playback() {
        if (finished) navigate(0)
        playing = !playing
        if (playing && !progress.running) progress.start()
    }
    function choose(index) {
        playing = false
        preview = index
        problem = ""
    }
    function applyTheme() {
        playing = false
        applying = true
        problem = ""
        backend.apply(preview)
    }
    title: tr2("Myasec Tour", "Découvrir Myasec OS")
    width: Math.min(990, Screen.width - 44); height: Math.min(610, Screen.height - 135)
    minimumWidth: 700; minimumHeight: 450
    color: design.canvas; visible: true; font.family: design.family
    onClosing: (event) => { if (applying) event.accepted = false }
    UI.Style { id: design; dark: win.dark; reducedMotion: win.reduceMotion }
    Connections {
        target: win.backend
        function onApplied(ok) {
            win.applying = false
            if (ok) {
                win.currentTheme = win.preview
                win.dark = win.currentTheme === 0
            } else {
                win.problem = win.tr2("Could not apply this theme.", "Impossible d’appliquer ce thème.")
            }
        }
    }
    Shortcut { sequence: "Ctrl+L"; onActivated: win.french = !win.french }
    Shortcut { sequence: "1"; enabled: win.page === 1 && !win.applying; onActivated: win.choose(0) }
    Shortcut { sequence: "2"; enabled: win.page === 1 && !win.applying; onActivated: win.choose(1) }
    Shortcut { sequence: "3"; enabled: win.page === 1 && !win.applying; onActivated: win.choose(2) }
    Shortcut { sequence: "Right"; onActivated: win.navigate(win.page + 1) }
    Shortcut { sequence: "Left"; onActivated: win.navigate(win.page - 1) }
    Shortcut { sequence: "Escape"; onActivated: win.close() }
    Shortcut { sequence: "Home"; onActivated: win.navigate(0) }
    Shortcut { sequence: "End"; onActivated: win.navigate(pages.count - 1) }
    QtObject { id: progressTarget; property real fraction: 0 }
    NumberAnimation {
        id: progress
        target: progressTarget; property: "fraction"; from: 0; to: 1
        duration: 8500
        paused: running && (!win.playing || !win.active || !win.visible)
        onFinished: {
            if (win.page < pages.count - 1) {
                pages.incrementCurrentIndex()
                restart()
            } else {
                win.playing = false
                win.finished = true
            }
        }
    }
    component Action: UI.Pill {
        theme: design; implicitHeight: 40
        font.pixelSize: 15; leftPadding: 21; rightPadding: 21
    }
    component Heading: Text {
        color: design.ink
        font.family: design.family; font.weight: Font.DemiBold
        font.pixelSize: Math.round(47 * win.unit); font.letterSpacing: -1.6 * win.unit
        wrapMode: Text.WordWrap; lineHeight: 1.03
    }
    component Copy: Text {
        color: design.secondary
        font.family: design.family; font.pixelSize: Math.max(14, 17 * win.unit)
        lineHeight: 1.2; wrapMode: Text.WordWrap
    }
    component Detail: Item {
        id: detail
        clip: true
        required property string heading
        required property string copy
        required property url image
        default property alias controls: actions.data
        property alias loaded: device.ready
        // Explicit data avoids parenting the preview to the action column.
        data: [
            Image {
                x: detail.width * 0.34; y: detail.height * 0.06
                width: detail.width * 0.82; height: detail.height * 0.88
                source: "../ui/Halo.svg"; opacity: win.dark ? 0.67 : 0.4
            },
            UI.DisplayFrame {
                id: device
                width: Math.round(Math.min(detail.width * 0.545, detail.height * 1.49))
                anchors.verticalCenter: parent.verticalCenter
                x: detail.width * 0.963 - width
                source: detail.image
            },
            Column {
                x: Math.round(parent.width * 0.056); anchors.verticalCenter: parent.verticalCenter
                width: Math.round(parent.width * 0.334)
                spacing: Math.round(18 * win.unit)
                Heading { width: parent.width; text: detail.heading }
                Copy { width: parent.width; text: detail.copy }
                Column { id: actions; width: parent.width; spacing: 13 * win.unit }
            }
        ]
    }
    RowLayout {
        id: top
        anchors.left: parent.left; anchors.right: parent.right; anchors.top: parent.top
        anchors.leftMargin: 27; anchors.rightMargin: 22; height: Math.round(61 * win.unit)
        spacing: 8
        Image { source: "mark.svg"; Layout.preferredWidth: 27; Layout.preferredHeight: 27 }
        Text { text: "0.5.1 Alpha"; color: design.secondary; font.pixelSize: 13; font.weight: Font.Medium }
        Item { Layout.fillWidth: true }
        UI.Pill {
            theme: design; text: win.french ? "EN" : "FR"; filled: true
            Accessible.name: win.french ? "English" : "Français"
            leftPadding: 12; rightPadding: 12; implicitHeight: 31
            onClicked: win.french = !win.french
        }
    }
    Row {
        anchors.centerIn: top; spacing: 4 * win.unit
        Repeater {
            model: win.chapters
            UI.Pill {
                required property int index
                required property string modelData
                theme: design; text: modelData; filled: index === win.page
                font.pixelSize: 13; font.weight: index === win.page ? Font.DemiBold : Font.Normal
                implicitHeight: 32; leftPadding: 14; rightPadding: 14
                Accessible.selected: index === win.page
                onClicked: win.navigate(index)
            }
        }
    }
    SwipeView {
        id: pages
        anchors.top: top.bottom; anchors.bottom: bottom.top
        anchors.left: parent.left; anchors.right: parent.right
        clip: true
        interactive: !win.reduceMotion
        onCurrentIndexChanged: {
            win.problem = ""
            if (!win.playing) {
                progress.stop()
                progressTarget.fraction = 0
                win.finished = false
            }
        }
        Binding { target: pages.contentItem; property: "highlightMoveDuration"; value: design.reveal }
        Connections {
            target: pages.contentItem
            function onDraggingChanged() {
                if (pages.contentItem.dragging) win.playing = false
            }
        }
        Item {
            id: hero
            clip: true
            Column {
                id: titleGroup
                anchors.top: parent.top; anchors.topMargin: Math.round(5 * win.unit)
                anchors.horizontalCenter: parent.horizontalCenter
                spacing: 2
                Heading {
                    anchors.horizontalCenter: parent.horizontalCenter
                    text: "Myasec OS"; font.pixelSize: Math.round(64 * win.unit)
                    font.letterSpacing: -3 * win.unit
                }
                Copy {
                    anchors.horizontalCenter: parent.horizontalCenter
                    text: win.tr2("Cybersecurity, DevOps and cloud on one desktop.",
                                  "Cybersécurité, DevOps et cloud sur un seul bureau.")
                    font.pixelSize: Math.round(19 * win.unit); font.weight: Font.Medium
                }
            }
            UI.Showcase {
                id: showcase
                anchors.top: titleGroup.bottom; anchors.bottom: start.top
                anchors.topMargin: 7 * win.unit; anchors.bottomMargin: 10 * win.unit
                anchors.horizontalCenter: parent.horizontalCenter
                width: parent.width * 0.88; screens: win.screens; animate: !win.reduceMotion
            }
            Row {
                id: start
                anchors.bottom: parent.bottom; anchors.bottomMargin: 5
                anchors.horizontalCenter: parent.horizontalCenter; spacing: 3
                Action {
                    text: win.tr2("Explore the desktop", "Explorer le bureau"); highlight: true
                    onClicked: win.navigate(1)
                }
                Action { text: win.tr2("Open Toolbox  ›", "Ouvrir Toolbox  ›"); link: true; onClicked: win.launch("tools") }
            }
        }
        Detail {
            id: appearance
            heading: win.tr2("Make it\nyours.", "À votre\nimage.")
            copy: win.tr2("Preview the desktop before applying its colors and wallpaper.",
                          "Prévisualisez le bureau avant d’appliquer ses couleurs et son fond d’écran.")
            image: win.screens + win.files[win.preview] + ".png"
            Row {
                spacing: 9
                Repeater {
                    model: ["#8871ff", "#2caff5", "#ff9476"]
                    AbstractButton {
                        id: swatch
                        required property int index
                        required property string modelData
                        implicitHeight: 37; implicitWidth: 37; enabled: !win.applying
                        Accessible.name: win.names[index]; Accessible.selected: win.preview === index
                        onClicked: win.choose(index)
                        background: Rectangle {
                            radius: width / 2; color: "transparent"
                            border.width: 2
                            border.color: swatch.visualFocus ? design.accent : win.preview === swatch.index ? design.ink : swatch.hovered ? design.secondary : "transparent"
                            Rectangle {
                                anchors.fill: parent; anchors.margins: 5; radius: width / 2
                                gradient: Gradient {
                                    GradientStop { position: 0; color: Qt.lighter(swatch.modelData, 1.3) }
                                    GradientStop { position: 1; color: Qt.darker(swatch.modelData, 1.4) }
                                }
                            }
                        }
                    }
                }
                Text {
                    anchors.verticalCenter: parent.verticalCenter; color: design.ink
                    text: win.names[win.preview]; font.pixelSize: 14; font.weight: Font.Medium
                }
            }
            Action {
                enabled: !win.applying && win.currentTheme !== win.preview
                highlight: enabled; filled: !enabled
                text: win.applying ? win.tr2("Applying…", "Application…")
                    : win.currentTheme === win.preview ? win.tr2("Current theme", "Thème actuel")
                    : win.tr2("Apply theme", "Appliquer le thème")
                onClicked: win.applyTheme()
            }
        }
        Detail {
            id: shortcuts
            heading: win.tr2("In control.", "À portée\nde main.")
            copy: win.tr2("Open Control Center for sound, display and Focus.",
                          "Le centre de contrôle réunit le son, l’écran et le mode concentration.")
            image: win.screens + "control-Eclipse.png"
            Row {
                spacing: 5
                Repeater {
                    model: ["Meta", win.tr2("Shift", "Maj"), "C"]
                    Rectangle {
                        required property string modelData
                        width: key.implicitWidth + 20; height: 34; radius: 8
                        color: design.surface; border.color: design.hairline
                        Text { id: key; anchors.centerIn: parent; font.pixelSize: 14; color: design.ink; text: parent.modelData }
                    }
                }
            }
            Copy { width: parent.width; text: win.tr2("Alt + Space opens search.", "Alt + Espace ouvre la recherche.") }
        }
        Detail {
            id: toolbox
            heading: win.tr2("Ready to\nexplore.", "Prêt pour\nl’analyse.")
            copy: win.tr2("Open a sample capture in Wireshark, even offline. Toolbox includes %1 packages and %2 optional profiles.",
                          "Ouvrez une capture dans Wireshark, même hors ligne. Toolbox propose %1 paquets et %2 profils en option.").arg(win.packageCount).arg(win.profileCount)
            image: win.screens + "wireshark.png"
            Action { highlight: true; text: win.tr2("Open sample", "Ouvrir la capture"); onClicked: win.launch("sample") }
            Action { link: true; leftPadding: 1; text: win.tr2("Explore profiles  ›", "Voir les profils  ›"); onClicked: win.launch("profiles") }
        }
    }
    Item {
        id: bottom
        anchors.left: parent.left; anchors.right: parent.right; anchors.bottom: parent.bottom
        height: Math.round(62 * win.unit)
        Row {
            anchors.centerIn: parent; spacing: 6
            Repeater {
                model: win.chapters
                AbstractButton {
                    id: track
                    required property int index
                    required property string modelData
                    implicitHeight: 32; implicitWidth: index === win.page ? 50 : 18
                    Accessible.name: modelData; Accessible.selected: index === win.page
                    onClicked: win.navigate(index)
                    background: Rectangle {
                        color: "transparent"; border.width: track.visualFocus ? 1 : 0
                        border.color: design.accent; radius: 12
                        Rectangle {
                            anchors.centerIn: parent; width: track.width - 10; height: 7; radius: 4
                            color: track.hovered ? design.secondary : design.hairline
                            Rectangle {
                                height: parent.height; radius: 4; color: design.ink
                                width: parent.width * (progress.running ? progressTarget.fraction : 1)
                                visible: track.index === win.page
                            }
                        }
                    }
                }
            }
            UI.Pill {
                theme: design; filled: true; implicitHeight: 32; implicitWidth: 32
                leftPadding: 0; rightPadding: 0
                Accessible.name: win.finished ? win.tr2("Replay", "Rejouer") : win.playing ? "Pause" : win.tr2("Play", "Lecture")
                text: win.finished ? "↻" : win.playing ? "Ⅱ" : "▶"; font.pixelSize: win.finished ? 18 : 12
                onClicked: win.playback()
            }
        }
        Text {
            visible: win.problem !== ""
            anchors.verticalCenter: parent.verticalCenter; x: 25; width: win.width * 0.30
            font.pixelSize: 13; wrapMode: Text.WordWrap; text: win.problem; color: design.ink
        }
        UI.Pill {
            anchors.right: parent.right; anchors.rightMargin: 15; anchors.verticalCenter: parent.verticalCenter
            theme: design; link: true; text: win.tr2("Done", "Terminé"); enabled: !win.applying
            onClicked: win.close()
        }
    }
}
