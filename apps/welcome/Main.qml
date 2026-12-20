import QtQuick
import QtQuick.Controls.Basic
import "../ui" as UI

ApplicationWindow {
    id: win
    required property QtObject backend
    required property var initial
    required property var catalog
    required property var hardware
    required property var routes
    required property var zones
    required property var maps
    required property bool preview
    required property bool reduceMotion
    property string mode: initial.mode
    property string page: initial.page
    property bool french: initial.french
    property string layoutCode: initial.keyboard
    property string appearance: initial.theme
    property var choices: initial.profiles
    property bool large: initial.large
    property bool contrast: initial.contrast
    property bool motion: initial.motion
    property bool remember: initial.remember
    property string zone: initial.zone
    property string region: initial.region
    property bool connected: false
    property var networks: []
    property bool busy: false
    property bool dismissed: false
    property string problem: ""
    readonly property bool custom: mode === "custom"
    readonly property var steps: routes[mode]
    readonly property int position: steps.indexOf(page)
    readonly property bool editing: sample.activeFocus || city.activeFocus
    readonly property bool compact: height < 575 || width < 770
    readonly property var themes: ["Eclipse", "Azur", "Aurore"]
    readonly property var themeNames: ["Éclipse", "Azur", "Aurore"]
    readonly property var keys: ["cyber", "blue", "devops", "cloud", "devsecops", "developer", "lab"]
    readonly property var names: [tr2("Cybersecurity", "Cybersécurité"), "Blue Team", "DevOps", "Cloud",
                                  "DevSecOps", tr2("Developer", "Développement"), "Home Lab"]
    readonly property string keep: tr2("Current settings", "Réglages actuels")
    readonly property string keyboardName: layoutCode === "keep" ? keep : layoutCode === "fr" ? "Français · AZERTY" : "U.S. · QWERTY"
    readonly property string themeName: appearance === "keep" ? keep : themeNames[themes.indexOf(appearance)]
    readonly property string zoneName: zone === "system" ? tr2("System time", "Heure du système") : zone || keep
    readonly property string localeCode: region || (french ? "fr_FR" : "en_US")
    readonly property string keyboardHint: tr2("Plasma applies this layout at next sign-in. The login screen keeps its US keyboard.",
                                              "Le clavier change à la prochaine session. L’écran de connexion reste en QWERTY américain.")

    function tr2(en, fr) { return french ? fr : en }
    function values() {
        const data = {mode, page, french, keyboard: layoutCode, theme: appearance, profiles: choices}
        if (custom) Object.assign(data, {large, contrast, motion, remember, zone, region})
        return data
    }
    function persist(later) {
        if (dismissed) return true
        const ok = backend.checkpoint(values(), later)
        problem = ok ? "" : tr2("Unable to save. Check the available disk space.",
                                "Échec de l’enregistrement. Vérifiez l’espace disponible.")
        return ok
    }
    function navigate(step) {
        if (busy || dismissed || step < 0 || step >= steps.length) return
        stage.forceActiveFocus()
        sample.clear()
        city.clear()
        page = steps[step]
        persist(false)
        if (!design.reducedMotion) reveal.restart()
    }
    function dismiss(later) {
        if (!busy && persist(later)) {
            dismissed = true
            close()
        }
    }
    function next() {
        if (busy) return
        if (dismissed) close()
        else if (position < steps.length - 1) navigate(position + 1)
        else if (preview) dismiss(false)
        else {
            problem = ""
            busy = true
            backend.finish(values())
        }
    }
    function launch(key) {
        if (!backend.launch(key)) problem = tr2("Could not open this app.", "Impossible d’ouvrir cette application.")
        else if (dismissed) close()
    }
    function choose(index) {
        if (busy || dismissed) return
        if (page === "mode" && index < 2) mode = index ? "custom" : "express"
        else if (page === "basics" && index < 2) {
            layoutCode = index ? "fr" : "us"
            sample.clear()
        } else if (page === "access" && index < 3) {
            if (index === 0) large = !large
            if (index === 1) contrast = !contrast
            if (index === 2) motion = !motion
        } else if (page === "region" && index < 2) region = index ? "fr_FR" : "en_US"
        else if (page === "privacy" && index === 0) remember = !remember
        else if (page === "theme" && index < themes.length) appearance = themes[index]
        else if (page === "profiles" && index < keys.length) {
            const id = keys[index]
            choices = choices.includes(id) ? choices.filter(k => k !== id) : choices.concat(id)
        } else return
        persist(false)
    }
    function selectZone(name) {
        zone = name
        city.clear()
        stage.forceActiveFocus()
        persist(false)
    }
    function reviewRows() {
        const rows = [
            [tr2("Language", "Langue"), french ? "Français" : "English"],
            [tr2("Keyboard", "Clavier"), keyboardName],
            [tr2("Appearance", "Apparence"), themeName],
            [tr2("Profiles", "Profils"), choices.length ? choices.map(k => names[keys.indexOf(k)]).join(", ") : tr2("None", "Aucun")]]
        if (custom) rows.push([tr2("Region", "Région"), zoneName + "  ·  " + (region === "fr_FR" ? tr2("French formats", "Formats français") : region === "en_US" ? tr2("US formats", "Formats US") : keep)],
                              [tr2("Motion", "Animations"), motion ? tr2("Reduced", "Réduites") : tr2("Standard", "Standard")],
                              [tr2("Welcome history", "Choix Welcome"), remember ? tr2("Keep a copy", "Copie locale") : tr2("Clear on finish", "Effacés à la fin")])
        return rows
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
        if (!design.reducedMotion) reveal.start()
    }
    UI.Style {
        id: design; dark: false
        readonly property int zoom: win.custom && win.large ? 2 : 0
        contrast: win.custom && win.contrast
        reducedMotion: win.custom ? win.motion : win.reduceMotion
    }
    Connections {
        target: win.backend
        function onConnection(ok) { win.connected = ok }
        function onWifi(items) { win.networks = items }
        function onFinished(ok) {
            win.busy = false
            if (ok) {
                win.dismissed = true
                win.page = "ready"
                if (!design.reducedMotion) reveal.restart()
            } else win.problem = win.tr2("Setup incomplete. Review your settings and try again.",
                                         "Configuration incomplète. Vérifiez vos choix et réessayez.")
        }
    }
    Timer {
        interval: 4500; triggeredOnStart: true; running: win.page === "network" || win.page === "basics"; repeat: true
        onTriggered: { win.backend.refresh(); if (win.page === "network") win.backend.scan(false) }
    }
    Shortcut { sequence: "Escape"; onActivated: { if (win.editing) stage.forceActiveFocus(); else win.close() } }
    Shortcut { sequence: "Ctrl+L"; enabled: !win.busy && !win.dismissed; onActivated: { win.french = !win.french; win.persist(false) } }
    Shortcut { sequence: "Ctrl+T"; enabled: win.page === "basics"; onActivated: sample.forceActiveFocus() }
    Shortcut { sequence: "Ctrl+F"; enabled: win.page === "region"; onActivated: city.forceActiveFocus() }
    Shortcut { sequence: "Left"; enabled: !win.editing; onActivated: win.navigate(win.position - 1) }
    Shortcut { sequence: "Right"; enabled: !win.editing; onActivated: win.navigate(win.position + 1) }
    Shortcut { sequence: "Return"; enabled: !win.editing; onActivated: win.next() }
    Shortcut { sequence: "Enter"; enabled: !win.editing; onActivated: win.next() }
    Repeater {
        model: 7
        Item {
            id: keyItem
            required property int index
            Shortcut { enabled: !win.editing; sequence: String(keyItem.index + 1); onActivated: win.choose(keyItem.index) }
        }
    }
    component Heading: Text {
        width: parent.width; color: design.ink; horizontalAlignment: Text.AlignHCenter
        font.pixelSize: (win.compact ? 25 : 30) + design.zoom; font.weight: Font.DemiBold
        font.letterSpacing: -0.85; wrapMode: Text.Wrap
    }
    component Hint: Text {
        width: parent.width; color: design.secondary; font.pixelSize: (win.compact ? 13 : 14) + design.zoom
        horizontalAlignment: Text.AlignHCenter; wrapMode: Text.Wrap; lineHeight: 1.15
    }
    component Step: Column {
        anchors.centerIn: parent
        width: Math.min(630, parent.width - 24)
        spacing: win.compact ? 8 : 13
    }
    component Option: Choice {
        theme: design
        anchors.horizontalCenter: parent.horizontalCenter
        width: Math.min(452, parent.width)
        height: win.compact ? 45 : 54
    }
    component Link: UI.Pill {
        theme: design; link: true; font.pixelSize: 14 + design.zoom
        anchors.horizontalCenter: parent.horizontalCenter
    }
    component Pair: Row {
        id: pair
        property int active
        required property var labels
        signal pick(int index)
        width: Math.min(parent.width, 440); spacing: 10
        anchors.horizontalCenter: parent.horizontalCenter
        Repeater {
            model: pair.labels
            Choice {
                required property int index
                required property string modelData
                theme: design; text: modelData; selected: index === pair.active
                width: (pair.width - pair.spacing) / 2; height: win.compact ? 39 : 44
                onClicked: pair.pick(index)
            }
        }
    }
    Repeater {
        model: 8
        Rectangle {
            required property int index
            anchors.fill: sheet; anchors.margins: -index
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
        MouseArea { anchors.top: parent.top; width: parent.width; height: 54; onPressed: win.startSystemMove() }
        Row {
            anchors.left: parent.left; anchors.leftMargin: 24; y: 20; spacing: 8
            Image { source: "Mark.svg"; width: 22; height: 17 }
            Text {
                text: "Myasec OS" + (win.preview ? win.tr2("  ·  Preview", "  ·  Aperçu") : "")
                    + (win.page === "mode" || win.dismissed ? "" : win.custom ? win.tr2("  ·  Custom", "  ·  Personnalisée") : "  ·  Express")
                color: "#424d5c"; font.pixelSize: 13 + design.zoom; font.weight: Font.DemiBold
            }
        }
        Row {
            anchors.right: parent.right; anchors.rightMargin: 9; y: 10
            visible: !win.dismissed; enabled: !win.busy
            UI.Pill {
                theme: design; filled: true; text: win.french ? "English" : "Français"
                onClicked: { win.french = !win.french; win.persist(false) }
            }
            UI.Pill {
                theme: design; link: true
                text: win.preview ? win.tr2("Close", "Fermer") : win.tr2("Set Up Later", "Configurer plus tard")
                onClicked: win.dismiss(true)
            }
        }
        Item {
            id: stage
            anchors { top: parent.top; topMargin: 47; bottom: footer.top; bottomMargin: 5; left: parent.left; right: parent.right }
            enabled: !win.busy
            ParallelAnimation {
                id: reveal
                NumberAnimation { target: stage; property: "opacity"; from: 0.15; to: 1; duration: 280 }
                NumberAnimation { target: rise; property: "y"; from: 12; to: 0; duration: 350; easing.type: Easing.OutCubic }
            }
            transform: Translate { id: rise }
            Step {
                visible: win.page === "mode"
                Image {
                    source: "Globe.svg"; anchors.horizontalCenter: parent.horizontalCenter
                    width: win.compact ? 94 : 144; height: width
                }
                Heading { text: win.tr2("Welcome to Myasec OS", "Bienvenue sur Myasec OS") }
                Hint { text: win.tr2("How would you like to set up your desktop?", "Comment souhaitez-vous configurer votre bureau ?") }
                Option {
                    text: win.tr2("Express setup", "Configuration express"); artwork: "Express.svg"
                    detail: win.tr2("Language, keyboard, profiles and theme", "Langue, clavier, profils et thème")
                    selected: !win.custom; onClicked: win.choose(0); height: win.compact ? 59 : 71
                }
                Option {
                    text: win.tr2("Custom setup", "Configuration personnalisée"); artwork: "Custom.svg"
                    detail: win.tr2("Region, accessibility and privacy options", "Région, accessibilité et confidentialité")
                    selected: win.custom; onClicked: win.choose(1); height: win.compact ? 59 : 71
                }
            }
            Step {
                visible: win.page === "basics"
                Keyboard {
                    width: win.compact ? 155 : 209; anchors.horizontalCenter: parent.horizontalCenter
                    azerty: win.layoutCode === "fr"; visible: win.layoutCode !== "keep"
                }
                Heading { text: win.tr2("Language and keyboard", "Langue et clavier") }
                Pair {
                    labels: ["English", "Français"]; active: win.french ? 1 : 0
                    onPick: index => { win.french = index === 1; win.persist(false) }
                }
                Pair {
                    labels: ["U.S. · QWERTY", "Français · AZERTY"]
                    active: win.layoutCode === "keep" ? -1 : win.layoutCode === "us" ? 0 : 1
                    onPick: index => win.choose(index)
                }
                Link {
                    visible: win.initial.keyboard === "keep"; text: win.keep
                    onClicked: { win.layoutCode = "keep"; sample.clear(); win.persist(false) }
                }
                Field {
                    id: sample; theme: design
                    placeholderText: win.tr2("Type here to test the keyboard", "Tapez ici pour tester le clavier")
                    onAccepted: stage.forceActiveFocus()
                    Keys.onPressed: event => {
                        if (event.modifiers & (Qt.ControlModifier | Qt.MetaModifier)) return
                        const level = ((event.modifiers & Qt.ShiftModifier) ? 1 : 0)
                                    + ((event.modifiers & Qt.GroupSwitchModifier) ? 2 : 0)
                        const glyph = win.maps[win.layoutCode]?.[event.nativeScanCode + ":" + level]
                        if (glyph) {
                            event.accepted = true
                            if (selectedText.length) remove(selectionStart, selectionEnd)
                            insert(cursorPosition, glyph)
                        }
                    }
                }
                Hint { text: win.keyboardHint }
                Link {
                    visible: !win.custom
                    text: win.connected ? win.tr2("Network settings…", "Réglages réseau…")
                                        : win.tr2("Connect to a network (optional)…", "Se connecter au réseau (facultatif)…")
                    onClicked: win.launch("network")
                }
            }
            Step {
                visible: win.page === "access"
                Heading { text: win.tr2("Accessibility", "Accessibilité") }
                Hint { text: win.tr2("Adjust Welcome now. You can also reduce motion across Plasma.",
                                     "Adaptez Welcome dès maintenant et réduisez les animations de Plasma.") }
                Option { text: win.tr2("Larger text in Welcome", "Texte agrandi dans Welcome"); selected: win.large; multiple: true; onClicked: win.choose(0) }
                Option { text: win.tr2("Increase contrast in Welcome", "Contraste renforcé dans Welcome"); selected: win.contrast; multiple: true; onClicked: win.choose(1) }
                Option { text: win.tr2("Reduce motion in Welcome and Plasma", "Réduire les animations de Welcome et Plasma"); selected: win.motion; multiple: true; onClicked: win.choose(2) }
                Link { text: win.tr2("More accessibility settings…", "Autres réglages d’accessibilité…"); onClicked: win.launch("access") }
            }
            Step {
                visible: win.page === "region"
                Heading { text: win.tr2("Region and time", "Région et heure") }
                Hint { text: win.tr2("Choose your time zone and how dates and numbers appear in Plasma.",
                                     "Choisissez votre fuseau horaire et le format des dates et des nombres dans Plasma.") }
                Field {
                    id: city; theme: design
                    placeholderText: win.tr2("Find a city or time zone…", "Rechercher une ville ou un fuseau…")
                    onTextChanged: zoneList.positionViewAtBeginning()
                    onAccepted: if (zoneList.count) win.selectZone(zoneList.model[0])
                }
                ListView {
                    id: zoneList
                    anchors.horizontalCenter: parent.horizontalCenter
                    width: city.width; height: win.compact ? 76 : 114; clip: true
                    readonly property string query: city.text.trim().toLowerCase().replace(/ /g, "_")
                    model: query ? win.zones.filter(z => z.toLowerCase().includes(query))
                                 : ["", "system", "Europe/Paris", "Europe/London", "America/Montreal", "UTC"]
                    ScrollBar.vertical: ScrollBar {}
                    delegate: ItemDelegate {
                        required property string modelData
                        width: zoneList.width; height: 38
                        text: (modelData === "system" ? win.tr2("Use system time", "Heure du système")
                             : modelData.replace(/_/g, " ") || win.keep)
                        highlighted: modelData === win.zone
                        background: Rectangle { radius: 8; color: parent.highlighted ? "#daebff" : parent.hovered ? "#eaf2fe" : "white" }
                        contentItem: Text { text: parent.text; color: parent.highlighted ? design.action : design.ink; font.pixelSize: 14 + design.zoom; verticalAlignment: Text.AlignVCenter }
                        onClicked: win.selectZone(modelData)
                    }
                    Hint { visible: !zoneList.count; text: win.tr2("No matching time zone", "Aucun fuseau correspondant"); anchors.centerIn: parent }
                }
                Pair {
                    labels: [win.tr2("U.S. formats", "Formats US"), win.tr2("French formats", "Formats français")]
                    active: win.localeCode === "fr_FR" ? 1 : 0
                    onPick: index => win.choose(index)
                }
                Hint {
                    id: timeLabel
                    property int tick: 0
                    Timer { running: win.page === "region"; interval: 30000; repeat: true; onTriggered: timeLabel.tick++ }
                    text: win.page === "region" && tick >= 0 ? win.zoneName + "   ·   " + win.backend.clock(win.zone, win.localeCode) : ""
                }
            }
            Step {
                visible: win.page === "network"
                Image { source: "Network.svg"; width: win.compact ? 60 : 90; height: width * .9; anchors.horizontalCenter: parent.horizontalCenter }
                Heading { text: win.tr2("Network", "Réseau") }
                Hint {
                    text: win.connected ? win.tr2("A network connection is active.", "Une connexion réseau est active.")
                                        : win.tr2("You can finish setup offline.", "Vous pouvez terminer la configuration hors ligne.")
                }
                ListView {
                    anchors.horizontalCenter: parent.horizontalCenter
                    width: 440; clip: true; height: Math.min(Math.max(1, count), win.compact ? 2 : 3) * 38
                    model: win.networks
                    ScrollBar.vertical: ScrollBar {}
                    Hint { visible: win.networks.length === 0; anchors.centerIn: parent; text: win.tr2("No Wi-Fi networks detected", "Aucun réseau Wi-Fi détecté") }
                    delegate: Rectangle {
                        required property var modelData
                        width: 440; height: 37; color: "white"; radius: 9
                        Text {
                            anchors.verticalCenter: parent.verticalCenter; x: 14; width: 340; text: parent.modelData.name
                            textFormat: Text.PlainText; elide: Text.ElideRight; font.pixelSize: 14 + design.zoom; color: design.ink
                        }
                        Text {
                            anchors.verticalCenter: parent.verticalCenter; anchors.right: parent.right; anchors.rightMargin: 17
                            text: parent.modelData.signal + " %"; font.pixelSize: 13 + design.zoom; color: design.secondary
                        }
                    }
                }
                Row {
                    anchors.horizontalCenter: parent.horizontalCenter; spacing: 10
                    UI.Pill { theme: design; filled: true; text: win.tr2("Refresh", "Actualiser"); onClicked: win.backend.scan(true) }
                    UI.Pill {
                        theme: design; filled: true; link: true
                        text: win.tr2("Wi-Fi & Ethernet settings…", "Réglages Wi-Fi et Ethernet…")
                        onClicked: win.launch("network")
                    }
                }
            }
            Step {
                visible: win.page === "hardware"
                Heading { text: win.tr2("Your computer", "Votre ordinateur") }
                Hint { text: win.tr2("These details stay on your device.", "Ces informations restent sur votre appareil.") }
                Details {
                    theme: design; rowHeight: win.compact ? 31 : 39
                    rows: [
                        [win.tr2("Environment", "Environnement"), win.hardware.vm || win.tr2("Local system", "Système local")],
                        [win.tr2("Processor", "Processeur"), (win.hardware.cpu || "CPU") + "  × " + win.hardware.cores],
                        [win.tr2("Memory", "Mémoire"), win.hardware.ram + win.tr2(" GiB", " Gio")],
                        [win.tr2("Free storage", "Espace libre"), win.hardware.disk + win.tr2(" GiB", " Gio")],
                        [win.tr2("Graphics", "Graphismes"), win.hardware.gpu || win.tr2("Unavailable", "Non disponible")]]
                }
                Link { text: win.tr2("Display settings…", "Réglages de l’affichage…"); onClicked: win.launch("display") }
            }
            Step {
                visible: win.page === "theme"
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
                                    text: win.themeNames[themeOption.index]; font.pixelSize: 15 + design.zoom; font.weight: Font.Medium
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
                visible: win.page === "profiles"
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
                            theme: design; width: (parent.width - parent.spacing) / 2; height: win.compact ? 52 : 60
                            text: win.names[index]; selected: win.choices.includes(modelData); multiple: true
                            detail: win.catalog[modelData].slice(0, 2).join("  ·  ")
                            onClicked: win.choose(index)
                        }
                    }
                }
            }
            Step {
                visible: win.page === "privacy"
                Heading { text: win.tr2("Privacy", "Confidentialité") }
                Hint { text: win.tr2("Welcome sends no data. Your draft lets you resume setup on this computer.",
                                     "Welcome n’envoie aucune donnée. Votre brouillon permet de reprendre la configuration sur cet ordinateur.") }
                Option {
                    selected: win.remember; multiple: true
                    text: win.tr2("Keep a local copy of my choices", "Conserver une copie locale de mes choix")
                    onClicked: win.choose(0)
                }
                Hint {
                    text: win.remember ? win.tr2("Welcome will remember your preferences for next time.",
                                                "Welcome retrouvera vos préférences à la prochaine ouverture.")
                                       : win.tr2("After setup, Welcome keeps only a completion marker. Plasma and Toolbox keep your settings.",
                                                 "À la fin, Welcome conserve uniquement l’état « terminé ». Plasma et Toolbox gardent vos réglages.")
                }
                Link { text: win.tr2("Recent files settings…", "Réglages des fichiers récents…"); onClicked: win.launch("privacy") }
            }
            Step {
                visible: win.page === "review"
                Image { visible: !win.compact && !win.custom; source: "Mark.svg"; width: 72; height: 55; anchors.horizontalCenter: parent.horizontalCenter }
                Heading { text: win.preview ? win.tr2("Preview complete", "Fin de l’aperçu") : win.tr2("Review your settings", "Vérifiez vos réglages") }
                Hint {
                    text: win.preview ? win.tr2("Install Myasec OS to save these preferences.", "Installez Myasec OS pour enregistrer ces choix.")
                          : win.tr2("Language and keyboard take effect at next sign-in. Profiles stay in Toolbox.",
                                    "Langue et clavier seront actifs à la prochaine connexion. Les profils resteront dans Toolbox.")
                }
                Details { theme: design; rows: win.reviewRows(); rowHeight: win.compact ? 26 : 36 }
                Hint { text: "Myasec OS 0.5.1 Alpha"; font.pixelSize: 12 + design.zoom; visible: !win.compact || !win.custom }
            }
            Step {
                visible: win.dismissed
                Image { source: "Ready.svg"; width: win.compact ? 75 : 106; height: width; anchors.horizontalCenter: parent.horizontalCenter }
                Heading { text: win.tr2("Myasec OS is ready", "Votre Myasec OS est prêt") }
                Hint { text: win.tr2("Sign out and back in to use all your settings.", "Reconnectez-vous à votre session pour profiter de tous vos réglages.") }
                Link { text: win.tr2("Take a tour of Myasec OS", "Découvrir Myasec OS"); filled: true; onClicked: win.launch("tour") }
                Link { visible: win.choices.length > 0; text: win.tr2("View my profiles in Toolbox", "Voir mes profils dans Toolbox"); onClicked: win.launch("profiles") }
            }
        }
        Rectangle {
            id: footer
            anchors.bottom: parent.bottom; width: parent.width; height: win.compact ? 60 : 74
            color: "transparent"
            Rectangle { width: parent.width - 48; anchors.horizontalCenter: parent.horizontalCenter; height: 1; color: design.hairline }
            UI.Pill {
                theme: design; visible: win.position > 0 && !win.dismissed; enabled: !win.busy; filled: true
                anchors.left: parent.left; anchors.leftMargin: 24; anchors.verticalCenter: parent.verticalCenter
                text: win.tr2("Back", "Retour"); onClicked: win.navigate(win.position - 1)
            }
            Row {
                anchors.centerIn: parent; spacing: 8; visible: !win.problem && !win.dismissed
                Repeater {
                    model: win.steps.length
                    Rectangle {
                        required property int index
                        width: 7; height: 7; radius: 4; color: index === win.position ? design.action : "#c8cbd1"
                    }
                }
            }
            Hint { anchors.centerIn: parent; width: parent.width - 400; visible: !!win.problem; text: win.problem; color: "#ae3030"; font.pixelSize: 12 }
            UI.Pill {
                anchors.right: parent.right; anchors.rightMargin: 24; anchors.verticalCenter: parent.verticalCenter
                theme: design; highlight: true; enabled: !win.busy; width: Math.max(114, implicitWidth)
                text: win.busy ? win.tr2("Applying…", "Application…")
                    : win.dismissed ? win.tr2("Done", "Terminé")
                    : win.page === "review" ? (win.preview ? win.tr2("Close", "Fermer") : win.tr2("Apply & Finish", "Appliquer et terminer"))
                    : win.page === "network" && !win.connected ? win.tr2("Continue Offline", "Continuer hors ligne")
                    : win.tr2("Continue", "Continuer")
                onClicked: win.next()
            }
        }
    }
}
