// Initial layout only. Changing palettes must not remove user widgets or panels.
var bar = new Panel;
bar.location = "top";
bar.height = 28;
bar.opacity = "translucent";
bar.floating = false;
bar.floatingApplets = true;
var menu = bar.addWidget("org.kde.plasma.kickoff");
menu.currentConfigGroup = ["General"];
menu.writeConfig("icon", "myasec");
menu.writeConfig("menuLabel", "");
bar.addWidget("org.myasec.appname");
bar.addWidget("org.kde.plasma.appmenu");
bar.addWidget("org.kde.plasma.panelspacer");
bar.addWidget("org.kde.plasma.systemtray");
var control = bar.addWidget("org.myasec.control");
control.globalShortcut = "Meta+Shift+C";
bar.addWidget("org.kde.milou");
var clock = bar.addWidget("org.kde.plasma.digitalclock");
clock.currentConfigGroup = ["Appearance"];
clock.writeConfig("showDate", true);
clock.writeConfig("dateDisplayFormat", "BesideTime");
clock.writeConfig("dateFormat", "custom");
clock.writeConfig("customDateFormat", "ddd d MMM");
clock.writeConfig("autoFontAndSize", false);
clock.writeConfig("fontFamily", "Inter");
clock.writeConfig("fontWeight", 500);
clock.writeConfig("fontSize", 9);

var dock = new Panel;
dock.location = "bottom";
dock.height = 72;
dock.opacity = "translucent";
dock.floating = true;
dock.alignment = "center";
dock.lengthMode = "fit";
var tasks = dock.addWidget("org.kde.plasma.icontasks");
tasks.currentConfigGroup = ["General"];
tasks.writeConfig("launchers", [
    "applications:org.kde.dolphin.desktop",
    "applications:brave-browser.desktop",
    "applications:org.kde.konsole.desktop",
    "applications:org.kde.kate.desktop",
    "applications:org.kde.gwenview.desktop",
    "applications:org.kde.kcalc.desktop",
    "applications:org.kde.plasma-systemmonitor.desktop",
    "applications:org.myasec.appearance.desktop",
    "applications:systemsettings.desktop"
]);
dock.addWidget("org.kde.plasma.trash");

var screens = desktopsForActivity(currentActivity());
for (var i = 0; i < screens.length; ++i) {
    var desk = screens[i];
    desk.wallpaperPlugin = "org.kde.image";
    if (i === 0) {
        desk.addWidget("org.myasec.pulse", 28, 48, 324, 152);
    }
}
