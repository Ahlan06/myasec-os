import QtQuick
import QtQuick.Controls.Basic
import QtQuick.Layouts
import "../ui" as UI

ApplicationWindow {
    id: win
    required property QtObject backend
    required property var initial
    required property var catalog
    required property bool preview
    required property bool reduceMotion
    required property string hardware
    property int page: initial.page
    property bool french: initial.french
    property string layoutCode: initial.keyboard
    property string appearance: initial.theme
    property var choices: initial.profiles
    property bool connected: false
    property bool busy: false
    property bool dismissed: false
    property string problem: ""
    readonly property bool compact: height < 575 || width < 770
    readonly property var themes: ["Eclipse", "Azur", "Aurore"]
    readonly property var themeNames: ["Éclipse", "Azur", "Aurore"]
    readonly property var keys: ["cyber", "blue", "devops", "cloud", "devsecops", "developer", "lab"]
    readonly property var names: [tr2("Cybersecurity", "Cybersécurité"), "Blue Team", "DevOps", "Cloud",
                                  "DevSecOps", tr2("Developer", "Développement"), "Home Lab"]
    readonly property string keep: tr2("Keep current settings", "Conserver les réglages actuels")
    readonly property string keyboardName: layoutCode === "keep" ? keep : layoutCode === "fr" ? "Français · AZERTY" : "U.S. · QWERTY"
    readonly property string themeName: appearance === "keep" ? keep : themeNames[themes.indexOf(appearance)]
    readonly property int count: 6
    function tr2(en, fr) { return french ? fr : en }
    function values() {
        return {page, french, keyboard: layoutCode, theme: appearance, profiles: choices}
    }
    function persist(later) {
        const ok = backend.checkpoint(values(), later)
        problem = ok ? "" : tr2("Unable to save. Check the available disk space.",
                                "Échec de l’enregistrement. Vérifiez l’espace disponible.")
        return ok
    }
    function navigate(step) {
        if (busy || step < 0 || step >= count) return
        page = step
        persist(false)
        if (!reduceMotion) reveal.restart()
    }
    function dismiss(later) {
        if (!busy && persist(later)) {
            dismissed = true
            close()
        }
    }
    function next() {
        if (busy) return
        if (page < count - 1) navigate(page + 1)
        else if (preview) dismiss(false)
        else {
            problem = ""
            busy = true
            backend.finish(values())
        }
    }
    function choose(index) {
        if (busy) return
        if (page === 0 && index < 2) french = index === 1
        else if (page === 1 && index < 2) layoutCode = index ? "fr" : "us"
        else if (page === 3 && index < themes.length) appearance = themes[index]
        else if (page === 4 && index < keys.length) {
            const id = keys[index]
            choices = choices.includes(id) ? choices.filter(k => k !== id) : choices.concat(id)
        } else return
        persist(false)
    }

    title: tr2("Myasec Welcome", "Bienvenue sur Myasec OS")
    width: Math.min(850, Screen.width - 30)
    height: Math.min(606, Screen.height - 110)
    minimumWidth: 680; minimumHeight: 470
    visible: true; color: "transparent"; font.family: design.family
    flags: Qt.Window | Qt.FramelessWindowHint
    onClosing: (event) => {
        if (busy) event.accepted = false
        else if (!dismissed) persist(false)
    }
    Component.onCompleted: {
        if (!preview) persist(false)
        if (!reduceMotion) reveal.start()
    }
    UI.Style { id: design; dark: false; reducedMotion: win.reduceMotion }
    Connections {
        target: win.backend
        function onConnection(ok) { win.connected = ok }
        function onFinished(ok) {
            win.busy = false
            if (ok) { win.dismissed = true; win.close() }
            else win.problem = win.tr2("Setup incomplete. Review your settings and try again.",
                                       "Configuration incomplète. Vérifiez vos choix et réessayez.")
        }
    }
    Timer { interval: 4500; triggeredOnStart: true; running: win.page === 2; repeat: true; onTriggered: win.backend.refresh() }
    Shortcut { sequence: "Escape"; onActivated: win.close() }
    Shortcut { sequence: "Ctrl+L"; enabled: !win.busy; onActivated: { win.french = !win.french; win.persist(false) } }
    Shortcut { sequence: "Left"; onActivated: win.navigate(win.page - 1) }
    Shortcut { sequence: "Right"; onActivated: win.navigate(win.page + 1) }
    Shortcut { sequence: "Return"; onActivated: win.next() }
    Shortcut { sequence: "Enter"; onActivated: win.next() }
    Repeater {
        model: 7
        Item {
            required property int index
            id: keyItem
            Shortcut { sequence: String(keyItem.index + 1); onActivated: win.choose(keyItem.index) }
        }
    }
    component Heading: Text {
        width: parent.width; color: design.ink; horizontalAlignment: Text.AlignHCenter
        font.pixelSize: win.compact ? 26 : 31; font.weight: Font.DemiBold
        font.letterSpacing: -0.85; wrapMode: Text.Wrap
    }
    component Hint: Text {
        width: parent.width; color: design.secondary; font.pixelSize: win.compact ? 13 : 14
        horizontalAlignment: Text.AlignHCenter; wrapMode: Text.Wrap; lineHeight: 1.18
    }
    component Step: Column {
        anchors.centerIn: parent
        width: Math.min(630, parent.width - 24)
        spacing: win.compact ? 9 : 13
    }
    component Mark: Image {
        source: "Mark.svg"; width: 76; height: 58
        anchors.horizontalCenter: parent.horizontalCenter
    }
    component Option: Choice {
        theme: design
        anchors.horizontalCenter: parent.horizontalCenter
        width: Math.min(384, parent.width)
        height: win.compact ? 43 : 51
    }

    Repeater {
        model: 8
        Rectangle {
            required property int index
            anchors.fill: sheet; anchors.margins: -index; anchors.verticalCenterOffset: 3
            color: "#07020f24"; radius: sheet.radius + index
        }
    }
    Rectangle {
        id: sheet
        anchors.fill: parent; anchors.margins: 10; radius: 25
        border.color: "#eaf7ff"; border.width: 1
        gradient: Gradient {
            GradientStop { position: 0; color: "#eaf4ff" }
            GradientStop { position: 0.39; color: "#f9fbfe" }
            GradientStop { position: 1; color: "#f5f5f7" }
        }
        MouseArea {
            anchors.top: parent.top; width: parent.width; height: 54
            onPressed: win.startSystemMove()
        }
        Row {
            anchors.left: parent.left; anchors.leftMargin: 24; y: 20; spacing: 8
            Image { source: "Mark.svg"; width: 22; height: 17 }
            Text {
                text: win.preview ? win.tr2("Myasec OS  ·  Preview", "Myasec OS  ·  Aperçu") : "Myasec OS"
                color: "#424d5c"; font.pixelSize: 13; font.weight: Font.DemiBold
            }
        }
        UI.Pill {
            anchors.right: parent.right; anchors.rightMargin: 9; y: 10
            theme: design; link: true; enabled: !win.busy
            text: win.preview ? win.tr2("Close", "Fermer") : win.tr2("Set Up Later", "Configurer plus tard")
            onClicked: win.dismiss(true)
        }
        Item {
            id: stage
            anchors { top: parent.top; topMargin: 47; bottom: footer.top; bottomMargin: 5; left: parent.left; right: parent.right }
            enabled: !win.busy
            SequentialAnimation {
                id: reveal
                ParallelAnimation {
                    NumberAnimation { target: stage; property: "opacity"; from: 0.15; to: 1; duration: 280 }
                    NumberAnimation { target: rise; property: "y"; from: 12; to: 0; duration: 350; easing.type: Easing.OutCubic }
                }
            }
            transform: Translate { id: rise }
            Step {
                visible: win.page === 0
                Image {
                    source: "Globe.svg"; anchors.horizontalCenter: parent.horizontalCenter
                    width: win.compact ? 111 : 164; height: width
                }
                Heading { text: win.tr2("Welcome to Myasec OS", "Bienvenue sur Myasec OS") }
                Hint { text: win.tr2("Choose the language for your desktop.", "Choisissez la langue de votre bureau.") }
                Item { width: 1; height: win.compact ? 0 : 4 }
                Option { text: "English"; selected: !win.french; onClicked: win.choose(0) }
                Option { text: "Français"; selected: win.french; onClicked: win.choose(1) }
            }
            Step {
                visible: win.page === 1
                Keyboard { width: win.compact ? 195 : 262; anchors.horizontalCenter: parent.horizontalCenter; azerty: win.layoutCode === "fr" }
                Heading { text: win.tr2("Your keyboard", "Votre clavier") }
                Hint { text: win.tr2("This layout takes effect the next time you sign in.",
                                     "La disposition choisie sera active à la prochaine connexion.") }
                Option { text: "U.S. · QWERTY"; selected: win.layoutCode === "us"; onClicked: win.choose(0) }
                Option { text: "Français · AZERTY"; selected: win.layoutCode === "fr"; onClicked: win.choose(1) }
                Option {
                    visible: win.initial.keyboard === "keep"; text: win.keep; selected: win.layoutCode === "keep"
                    onClicked: { win.layoutCode = "keep"; win.persist(false) }
                }
            }
            Step {
                visible: win.page === 2
                Image { source: "Network.svg"; width: 104; height: 94; anchors.horizontalCenter: parent.horizontalCenter }
                Heading { text: win.tr2("Network", "Réseau") }
                Hint {
                    text: win.connected ? win.tr2("A network connection is active.", "Une connexion réseau est active.")
                                        : win.tr2("You can finish setup offline.", "Vous pouvez terminer la configuration hors ligne.")
                }
                UI.Pill {
                    anchors.horizontalCenter: parent.horizontalCenter; theme: design; filled: true; link: true
                    text: win.tr2("Wi-Fi & Ethernet settings…", "Réglages Wi-Fi et Ethernet…")
                    onClicked: if (!win.backend.connections()) win.problem = win.tr2("Could not open Settings.", "Impossible d’ouvrir les réglages.")
                }
            }
            Step {
                visible: win.page === 3
                Heading { text: win.tr2("Choose a look", "Choisissez votre ambiance") }
                Hint { text: win.tr2("Your theme and wallpaper change when you finish setup.",
                                     "Le thème et le fond d’écran seront appliqués à la fin.") }
                Item { width: 1; height: 6 }
                Row {
                    width: parent.width; spacing: 12
                    Repeater {
                        model: win.themes
                        AbstractButton {
                            id: themeOption
                            required property int index
                            required property string modelData
                            readonly property bool chosen: win.appearance === modelData
                            width: (parent.width - 24) / 3; height: width * 0.70 + 42
                            Accessible.name: win.themeNames[index]
                            Accessible.role: Accessible.RadioButton; Accessible.checked: chosen
                            onClicked: win.choose(index)
                            background: Rectangle {
                                radius: 16; color: themeOption.chosen ? "#e5f1ff" : "#ffffff"
                                border.width: themeOption.visualFocus || themeOption.chosen ? 2 : 1
                                border.color: themeOption.visualFocus || themeOption.chosen ? design.action : design.hairline
                            }
                            contentItem: Item {
                                UI.DisplayFrame {
                                    anchors.horizontalCenter: parent.horizontalCenter; y: 13; width: parent.width - 24
                                    source: "../tour/screens/" + themeOption.modelData + ".png"
                                }
                                Text {
                                    anchors { bottom: parent.bottom; bottomMargin: 16; horizontalCenter: parent.horizontalCenter }
                                    text: win.themeNames[themeOption.index]; font.pixelSize: 15; font.weight: Font.Medium
                                    color: themeOption.chosen ? design.action : design.ink
                                }
                            }
                        }
                    }
                }
                UI.Pill {
                    visible: win.initial.theme === "keep"; text: win.keep; theme: design; link: true
                    anchors.horizontalCenter: parent.horizontalCenter
                    onClicked: { win.appearance = "keep"; win.persist(false) }
                }
            }
            Step {
                visible: win.page === 4
                Heading { text: win.tr2("What do you work on?", "Quels sont vos projets ?") }
                Hint { text: win.tr2("Save optional profiles in Toolbox. You decide when to download them.",
                                     "Retrouvez ces profils dans Toolbox et téléchargez-les quand vous le souhaitez.") }
                Grid {
                    columns: 2; width: parent.width; spacing: win.compact ? 7 : 10
                    Repeater {
                        model: win.keys
                        Choice {
                            required property string modelData
                            required property int index
                            theme: design; width: (parent.width - parent.spacing) / 2; height: win.compact ? 50 : 60
                            text: win.names[index]; selected: win.choices.includes(modelData); multiple: true
                            detail: win.catalog[modelData].slice(0, 2).join("  ·  ")
                            onClicked: win.choose(index)
                        }
                    }
                }
            }
            Step {
                visible: win.page === 5
                Mark { visible: !win.compact }
                Heading { text: win.preview ? win.tr2("Preview complete", "Fin de l’aperçu") : win.tr2("Review your settings", "Vérifiez vos réglages") }
                Hint {
                    text: win.preview ? win.tr2("Install Myasec OS to save these preferences.", "Installez Myasec OS pour enregistrer ces choix.")
                          : win.tr2("Your language and keyboard will change at the next sign-in.",
                                    "La langue et le clavier seront actifs à la prochaine connexion.")
                }
                Rectangle {
                    anchors.horizontalCenter: parent.horizontalCenter; width: Math.min(parent.width, 495)
                    height: review.height + 12; radius: 16; color: "#ffffff"; border.color: design.hairline
                    Column {
                        id: review; anchors.centerIn: parent; width: parent.width - 36
                        Repeater {
                            model: [
                                [win.tr2("Language", "Langue"), win.french ? "Français" : "English"],
                                [win.tr2("Keyboard", "Clavier"), win.keyboardName],
                                [win.tr2("Appearance", "Apparence"), win.themeName],
                                [win.tr2("Profiles", "Profils"), win.choices.length ? win.choices.map(k => win.names[win.keys.indexOf(k)]).join(", ") : win.tr2("None", "Aucun")]]
                            Item {
                                required property int index
                                required property var modelData
                                width: parent.width; height: Math.max(win.compact ? 33 : 39, value.implicitHeight + 10)
                                Rectangle { width: parent.width; height: 1; color: design.hairline; visible: parent.index > 0 }
                                Text { anchors.verticalCenter: parent.verticalCenter; text: parent.modelData[0]; font.pixelSize: 14; color: design.secondary }
                                Text {
                                    id: value; anchors.right: parent.right; anchors.verticalCenter: parent.verticalCenter
                                    text: parent.modelData[1]; width: parent.width - 125; wrapMode: Text.Wrap
                                    horizontalAlignment: Text.AlignRight; font.weight: Font.Medium; font.pixelSize: 14; color: design.ink
                                }
                            }
                        }
                    }
                }
                Hint { text: "Myasec OS 0.5 Alpha  ·  " + win.hardware; font.pixelSize: 12 }
            }
        }
        Rectangle {
            id: footer
            anchors.bottom: parent.bottom; width: parent.width; height: win.compact ? 60 : 74
            color: "transparent"
            Rectangle { width: parent.width - 48; anchors.horizontalCenter: parent.horizontalCenter; height: 1; color: design.hairline }
            UI.Pill {
                theme: design; visible: win.page > 0; enabled: !win.busy; filled: true
                anchors.left: parent.left; anchors.leftMargin: 24; anchors.verticalCenter: parent.verticalCenter
                text: win.tr2("Back", "Retour"); onClicked: win.navigate(win.page - 1)
            }
            Row {
                anchors.centerIn: parent; spacing: 8; visible: !win.problem
                Repeater {
                    model: win.count
                    Rectangle {
                        required property int index
                        width: 7; height: 7; radius: 4; color: index === win.page ? design.action : "#c8cbd1"
                    }
                }
            }
            Hint { anchors.centerIn: parent; width: parent.width - 400; visible: !!win.problem; text: win.problem; color: "#ae3030"; font.pixelSize: 12 }
            UI.Pill {
                anchors.right: parent.right; anchors.rightMargin: 24; anchors.verticalCenter: parent.verticalCenter
                theme: design; highlight: true; enabled: !win.busy; width: Math.max(114, implicitWidth)
                text: win.busy ? win.tr2("Applying…", "Application…")
                    : win.page === 5 ? (win.preview ? win.tr2("Close", "Fermer") : win.tr2("Apply & Finish", "Appliquer et terminer"))
                    : win.page === 2 && !win.connected ? win.tr2("Continue Offline", "Continuer hors ligne")
                    : win.tr2("Continue", "Continuer")
                onClicked: win.next()
            }
        }
    }
}
