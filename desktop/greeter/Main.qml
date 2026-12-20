// SPDX-License-Identifier: GPL-3.0-only
import QtQuick
import QtQuick.Controls.Basic as C

Rectangle {
    id: screen
    color: "#0a1524"
    width: 1280
    height: 800
    readonly property bool fr: Qt.locale().name.startsWith("fr")
    readonly property bool small: height < 620
    property date time: new Date()
    property bool sending: false
    property string failure: ""
    readonly property string loginName: accounts.count ? accounts.currentText : manual.text.trim()

    function submit() {
        if (sending || !loginName || sessions.currentIndex < 0) return
        sending = true
        failure = ""
        sddm.login(loginName, password.text, sessions.currentIndex)
        password.clear()
    }
    Timer { interval: 10000; repeat: true; running: true; onTriggered: screen.time = new Date() }
    Connections {
        target: sddm
        function onLoginFailed() {
            screen.sending = false
            screen.failure = screen.fr ? "Connexion refusée. Réessaie." : "Sign-in failed. Try again."
            password.forceActiveFocus()
        }
    }
    Image {
        anchors.fill: parent
        source: "file:///usr/share/wallpapers/MyasecEclipse/contents/images/1672x941.png"
        fillMode: Image.PreserveAspectCrop
    }
    Rectangle {
        anchors.fill: parent
        gradient: Gradient {
            GradientStop { position: 0; color: "#3008112a" }
            GradientStop { position: .5; color: "#44081520" }
            GradientStop { position: 1; color: "#aa060820" }
        }
    }
    component Label: Text {
        color: "white"
        font.family: "Inter"
        font.pixelSize: 14
        font.weight: Font.Medium
        textFormat: Text.PlainText
    }
    component Pill: C.Button {
        id: pill
        implicitHeight: 34
        leftPadding: 16
        rightPadding: 16
        contentItem: Label {
            text: pill.text
            horizontalAlignment: Text.AlignHCenter
            verticalAlignment: Text.AlignVCenter
            font.pixelSize: 13
        }
        background: Rectangle {
            radius: height/2
            color: pill.down || pill.hovered ? "#63ffffff" : "#360f1127"
            border.color: pill.visualFocus ? "white" : "#55ffffff"
        }
    }
    Row {
        x: 26; y: 22; spacing: 9
        Image { width: 26; height: 26; source: "mark.svg" }
        Label { text: "Myasec OS"; font.weight: Font.DemiBold; height: 26; verticalAlignment: Text.AlignVCenter }
    }
    Column {
        anchors.horizontalCenter: parent.horizontalCenter
        y: Math.max(50, screen.height * .11)
        Label {
            anchors.horizontalCenter: parent.horizontalCenter
            text: screen.time.toLocaleDateString(Qt.locale(), "dddd d MMMM")
            font.pixelSize: screen.small ? 17 : 23
        }
        Label {
            anchors.horizontalCenter: parent.horizontalCenter
            text: Qt.formatTime(screen.time, "HH:mm")
            font.pixelSize: screen.small ? 60 : Math.min(108, screen.height * .14)
            font.letterSpacing: -3
            font.weight: Font.DemiBold
        }
    }
    Column {
        anchors.horizontalCenter: parent.horizontalCenter
        anchors.bottom: parent.bottom
        anchors.bottomMargin: screen.small ? 48 : screen.height * .105
        spacing: 12
        Rectangle {
            anchors.horizontalCenter: parent.horizontalCenter
            width: screen.small ? 58 : 78
            height: width
            radius: width/2
            border.color: "#baffffff"
            gradient: Gradient {
                GradientStop { position: 0; color: "#66c8ff" }
                GradientStop { position: 1; color: "#125cb9" }
            }
            Label { anchors.centerIn: parent; text: screen.loginName.slice(0,1).toUpperCase() || "M"; font.pixelSize: parent.width * .46 }
        }
        Label {
            visible: accounts.count === 1
            anchors.horizontalCenter: parent.horizontalCenter
            text: screen.loginName
            font.pixelSize: 19
            font.weight: Font.DemiBold
        }
        C.ComboBox {
            id: accounts
            anchors.horizontalCenter: parent.horizontalCenter
            visible: count > 1
            model: userModel
            textRole: "name"
            currentIndex: Math.max(0, userModel.lastIndex)
            onActivated: { password.clear(); password.forceActiveFocus() }
        }
        C.TextField {
            id: manual
            visible: accounts.count === 0
            width: 260
            placeholderText: screen.fr ? "Utilisateur" : "Username"
            onAccepted: password.forceActiveFocus()
        }
        C.TextField {
            id: password
            width: 260
            height: 43
            leftPadding: 18
            rightPadding: 48
            echoMode: TextInput.Password
            readOnly: screen.sending
            placeholderText: screen.fr ? "Mot de passe" : "Password"
            placeholderTextColor: "#e5e5f4"
            color: "white"
            font.family: "Inter"
            font.pixelSize: 14
            background: Rectangle {
                radius: 22
                color: "#a52b2b4a"
                border.color: password.activeFocus ? "#c2cbedff" : "#60ffffff"
            }
            onAccepted: screen.submit()
            Pill {
                anchors.right: parent.right
                anchors.rightMargin: 5
                anchors.verticalCenter: parent.verticalCenter
                text: screen.sending ? "…" : "➜"
                width: 33; height: 33; padding: 0; leftPadding: 0; rightPadding: 0
                Accessible.name: screen.fr ? "Connexion" : "Sign in"
                onClicked: screen.submit()
            }
        }
        Label {
            anchors.horizontalCenter: parent.horizontalCenter
            text: screen.failure || (keyboard.capsLock ? (screen.fr ? "Verr. maj. activé" : "Caps Lock is on") : "")
            height: 20
            font.pixelSize: 13
        }
    }
    Row {
        anchors.left: parent.left
        anchors.bottom: parent.bottom
        anchors.margins: 20
        spacing: 10
        C.ComboBox {
            id: sessions
            visible: count > 1
            model: sessionModel
            textRole: "name"
            currentIndex: Math.max(0, sessionModel.lastIndex)
            onActivated: password.forceActiveFocus()
        }
        Pill {
            visible: keyboard.enabled && keyboard.layouts.length > 0
            text: keyboard.layouts[keyboard.currentLayout]?.shortName.toUpperCase() || ""
            onClicked: {
                keyboard.currentLayout = (keyboard.currentLayout + 1) % keyboard.layouts.length
                password.forceActiveFocus()
            }
        }
    }
    Row {
        anchors.right: parent.right
        anchors.bottom: parent.bottom
        anchors.margins: 20
        spacing: 10
        Pill { visible: sddm.canReboot; text: screen.fr ? "Redémarrer" : "Restart"; onClicked: sddm.reboot() }
        Pill { visible: sddm.canPowerOff; text: screen.fr ? "Éteindre" : "Shut Down"; onClicked: sddm.powerOff() }
    }
    Component.onCompleted: Qt.callLater(function() {
        if (accounts.count > 0) password.forceActiveFocus()
        else manual.forceActiveFocus()
    })
}
