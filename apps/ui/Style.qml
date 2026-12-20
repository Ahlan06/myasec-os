import QtQuick

// Shared roles for Myasec applications. Bind dark to the effective window palette.
QtObject {
    property bool dark: true
    property bool contrast: false
    property bool reducedMotion: false
    readonly property string family: "Inter"
    readonly property color canvas: dark ? "#09090c" : "#f5f5f7"
    readonly property color ink: dark ? "#f5f5f7" : "#1d1d1f"
    readonly property color secondary: contrast ? ink : dark ? "#b1b1ba" : "#555560"
    readonly property color hairline: contrast ? ink : dark ? "#26ffffff" : "#1c111117"
    readonly property color surface: dark ? "#1d1d22" : "#ffffff"
    readonly property color accent: dark ? "#65b6ff" : "#0066c4"
    readonly property color action: "#006bd6"
    readonly property int radius: 22
    readonly property int inset: 24
    readonly property int quick: reducedMotion ? 0 : 160
    readonly property int reveal: reducedMotion ? 0 : 440
}
