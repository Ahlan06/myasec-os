"""Generate native KDE packages into the Archiso staging tree, never the host."""
import json
import glass
from pathlib import Path
import shutil
import sys
import tarfile

source = Path(__file__).resolve().parent
root = Path(sys.argv[1]).resolve()
if root == Path("/") or not (root / "etc").is_dir():
    raise SystemExit("Pass an existing staging root")
share = root / "usr/share"


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(data, encoding="utf-8")


def copy(src, dest):
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(source / src, dest)


def metadata(folder, kind, ident, name, extra=None):
    info = {"KPlugin": {"Id": ident, "Name": name, "Version": "0.6",
                         "Authors": [{"Name": "Myasec OS"}], "License": "GPL-3.0-only",
                         "Icon": "myasec"}, "KPackageStructure": kind}
    info.update(extra or {})
    write(folder / "metadata.json", json.dumps(info, ensure_ascii=False, indent=2))


# Ship only the selected, pinned MacTahoe data. Never run upstream installers.
with tarfile.open(source / "tahoe/assets.tar.xz", "r:xz") as bundle:
    for asset in bundle:
        dest = Path(asset.name)
        if (not asset.isfile() or dest.is_absolute() or ".." in dest.parts
                or dest.parts[0] not in ("themes", "icons", "Kvantum")
                or dest.suffix not in (".svg", ".png", ".css", ".kvconfig")):
            raise ValueError(asset.name)
        path = share / dest
        path.parent.mkdir(parents=True, exist_ok=True)
        data = bundle.extractfile(asset).read()
        if path.suffix == ".kvconfig":
            # Software rendering has no reliable blur behind the Places sidebar.
            if b"\nopaque=" not in data:
                raise ValueError(f"Missing Kvantum opacity settings in {path}")
            data = data.replace(b"\nopaque=", b"\nopaque=dolphin,", 1)
        path.write_bytes(data)
for project in ("MacTahoe-gtk-theme", "MacTahoe-icon-theme", "MacTahoe-kde"):
    shutil.copytree(source / "tahoe" / project, share / "licenses" / project)
copy("tahoe/README.md", share / "doc/myasec/third-party.md")
copy("../LICENSE", share / "licenses/MacTahoe-kde/GPL-3.0")
write(root / "etc/xdg/Kvantum/kvantum.kvconfig", "[General]\ntheme=MacTahoe\n")
# These are per-system defaults. A user's own settings take precedence.
write(share / "glib-2.0/schemas/95_myasec.gschema.override", """[org.gnome.desktop.interface]
gtk-theme='MacTahoe-Dark'
color-scheme='prefer-dark'
font-name='Inter 10'
[org.gnome.desktop.wm.preferences]
button-layout='close,minimize,maximize:'
""")
for version in ("3.0", "4.0"):
    write(root / f"etc/gtk-{version}/settings.ini", """[Settings]
gtk-theme-name=MacTahoe-Dark
gtk-decoration-layout=close,minimize,maximize:
gtk-font-name=Inter 10
""")


def rgb(color):
    return ",".join(str(c) for c in bytes.fromhex(color))


def scheme(name, window, view, text, muted, accent, alt):
    lines = [f"[General]\nName=Myasec {name}\nColorScheme=Myasec{name}\n"]
    for part in ("Button", "Header", "Window", "View", "Tooltip", "Selection", "Complementary"):
        bg = view if part in ("View", "Tooltip") else window
        fg = text
        secondary = muted
        if part == "Selection":
            bg, fg, secondary = accent, ("15112a" if name == "Eclipse" else "ffffff"), text
        if part == "Complementary":
            bg, fg, secondary = "1b1b2b", "faf9ff", "b6b5c8"
        colors = {"BackgroundNormal": bg, "BackgroundAlternate": alt, "ForegroundNormal": fg,
                  "ForegroundInactive": secondary, "DecorationFocus": accent, "DecorationHover": accent,
                  "ForegroundActive": accent, "ForegroundLink": accent,
                  "ForegroundVisited": "aa74ca" if name == "Eclipse" else "8645aa"}
        lines.append(f"[Colors:{part}]\n" + "".join(f"{k}={rgb(v)}\n" for k,v in colors.items()))
    lines.append(f"[WM]\nactiveBackground={rgb(window)}\nactiveForeground={rgb(text)}\n"
                 f"inactiveBackground={rgb(alt)}\ninactiveForeground={rgb(muted)}\n")
    return "\n".join(lines)


def svg(a, b, body):
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
<defs><linearGradient id="t" x1="0" y1="0" x2="0.35" y2="1"><stop stop-color="#{a}"/><stop offset="1" stop-color="#{b}"/></linearGradient></defs>
{body}</svg>"""


def icons(theme, a, b):
    base = share / "icons" / theme
    write(base / "index.theme", f"""[Icon Theme]
Name={theme}
Inherits={"breeze-dark," if theme == "MyasecEclipse" else ""}breeze,hicolor
FollowsColorScheme=true
Example=folder
Directories=scalable/places,scalable/apps
""" + "".join(f"""
[scalable/{group}]
Size=48
MinSize=16
MaxSize=512
Type=Scalable
Context={group.title() if group == 'places' else 'Applications'}
""" for group in ("places", "apps")))
    places = base / "scalable/places"
    apps = base / "scalable/apps"
    write(apps / "myasec.svg",svg(a,b, """<path fill="url(#t)" d="M2 51 12 9 32 28 52 9 62 51 43 38 32 51 21 38Z"/>
<path fill="#fff" opacity=".36" d="M12 9 32 28V51L21 38ZM52 9 62 51 43 38Z"/>"""))
    launchers = {
        "file-manager": ("system-file-manager", "org.kde.dolphin", "dolphin"),
        "terminal": ("utilities-terminal", "konsole", "org.kde.konsole"),
        "text-editor": ("kate", "org.kde.kate"),
        "calc": ("accessories-calculator", "kcalc", "org.kde.kcalc"),
        "shotwell": ("gwenview", "org.kde.gwenview"),
        "preferences-system": ("systemsettings", "preferences-system"),
        "theme-config": ("preferences-desktop-theme", "org.myasec.appearance"),
        "utilities-system-monitor": ("utilities-system-monitor", "plasma-systemmonitor"),
    }
    for icon, aliases in launchers.items():
        for alias in aliases:
            (apps / (alias + ".svg")).symlink_to(f"../../../MacTahoe/apps/{icon}.svg")
    places.mkdir(parents=True, exist_ok=True)
    color = {"MyasecAzur": "blue", "MyasecEclipse": "purple", "MyasecAurore": "orange"}[theme]
    for icon in ("folder", "folder-documents", "folder-download", "folder-pictures",
                 "folder-music", "folder-videos", "folder-development", "folder-public",
                 "folder-templates", "user-desktop", "user-home", "folder-projects"):
        stem = {"folder-pictures": "folder-images", "folder-projects": "folder-code",
                "folder-development": "folder-code"}.get(icon, icon)
        (places / (icon + ".svg")).symlink_to(f"../../../MacTahoe/places/{color}-{stem}.svg")
    for alias in ("inode-directory", "folder-open", "folder-root"):
        (places / (alias + ".svg")).symlink_to("folder.svg")
    for icon in ("user-trash", "user-trash-full"):
        for suffix in ("", "-symbolic"):
            (places / (icon + suffix + ".svg")).symlink_to(f"../../../MacTahoe/places/{icon}.svg")


for name, label, colors, tint in [
    ("Eclipse", "Éclipse", ("242424","202022","f6f5ff","bbbad2","b29aff","323235"),("b8a6ff","5942e4")),
    ("Azur", "Azur", ("f5f5f7","f9fcff","102940","4c647c","006dc6","d9ebff"),("61d5ff","0070e2")),
    ("Aurore", "Aurore", ("faf6f4","fff9f5","421f2d","795461","ae3c4c","ffded5"),("ffb365","ec5259"))]:
    theme = "Myasec"+name
    ident = "org.myasec."+name.lower()+".desktop"
    pack = share / "plasma/look-and-feel" / ident
    paper = share / "wallpapers" / theme
    metadata(pack, "Plasma/LookAndFeel", ident, "Myasec "+label, {"X-Plasma-APIVersion":"2"})
    metadata(paper, "Wallpaper/Images", theme, "Myasec "+label)
    copy(f"art/{name}.png", paper / "contents/images/1672x941.png")
    copy(f"art/{name}-preview.png", pack / "contents/previews/preview.png")
    copy(f"art/{name}-preview.png", share / f"myasec/{name}-preview.png")
    copy("layout.js", pack / "contents/layouts/org.kde.plasma.desktop-layout.js")
    write(share / f"color-schemes/{theme}.colors", scheme(name, *colors))
    icons(theme, *tint)
    glass.decoration(share, theme, colors, rgb)
    style = share / "plasma/desktoptheme" / theme
    metadata(style, "Plasma/Theme", theme, "Myasec "+label, {"X-Plasma-API": "5.0"})
    glass.panel(style, name == "Eclipse")
    write(pack / "contents/defaults", f"""[kdeglobals][KDE]
widgetStyle={"kvantum-dark" if name == "Eclipse" else "kvantum"}
[kdeglobals][General]
ColorScheme={theme}
[kdeglobals][Icons]
Theme={theme}
[plasmarc][Theme]
name={theme}
[Wallpaper]
Image={theme}
[kwinrc][org.kde.kdecoration2]
library=org.kde.kwin.aurorae.v2
theme=__aurorae__svg__{theme}
BorderSize=None
""")
    write(pack / "contents/layouts/defaults", """[kwinrc][org.kde.kdecoration2]
ButtonsOnLeft=XIA
ButtonsOnRight=
""")

widget = share / "plasma/plasmoids/org.myasec.pulse"
metadata(widget, "Plasma/Applet", "org.myasec.pulse", "Myasec Pulse",
         {"X-Plasma-API-Minimum-Version": "6.0"})
copy("Pulse.qml", widget / "contents/ui/main.qml")
copy("appearance.py", share / "myasec/appearance.py")
write(share / "applications/org.myasec.appearance.desktop", """[Desktop Entry]
Type=Application
Name=Myasec Appearance
Name[fr]=Apparence Myasec
Icon=preferences-desktop-theme
Exec=/usr/bin/python /usr/share/myasec/appearance.py
Categories=Settings;DesktopSettings;
Keywords=Myasec;Theme;Wallpaper;Eclipse;Azur;Aurore;
""")
write(root / "etc/xdg/kdeglobals", """[General]
font=Inter,10,-1,5,400,0,0,0,0,0,0,0,0,0,0,1
menuFont=Inter,10,-1,5,400,0,0,0,0,0,0,0,0,0,0,1
toolBarFont=Inter,10,-1,5,400,0,0,0,0,0,0,0,0,0,0,1
[WM]
activeFont=Inter,10,-1,5,600,0,0,0,0,0,0,0,0,0,0,1
[KDE]
LookAndFeelPackage=org.myasec.eclipse.desktop
DefaultDarkLookAndFeel=org.myasec.eclipse.desktop
DefaultLightLookAndFeel=org.myasec.azur.desktop
""")

write(root / "etc/xdg/mimeapps.list", "[Default Applications]\n" + "".join(
    f"{kind}=brave-browser.desktop\n" for kind in ("text/html", "application/xhtml+xml",
    "x-scheme-handler/http", "x-scheme-handler/https", "x-scheme-handler/about", "x-scheme-handler/unknown")))

# Global login screen, independent of the temporary live account.
greeter = share / "sddm/themes/myasec"
shutil.copytree(source / "greeter", greeter)
mark = share / "icons/MyasecEclipse/scalable/apps/myasec.svg"
shutil.copyfile(mark, greeter / "mark.svg")
# Keep the same relative QML imports in the repository and on the live / installed desktop.
for directory in ("ui", "tour", "welcome"):
    tree = source.parent / "apps" / directory
    for asset in tree.rglob("*"):
        if asset.is_file() and asset.suffix in {".qml", ".svg", ".png", ".py", ".js", ".css"}:
            copy(asset, share / "myasec" / directory / asset.relative_to(tree))
copy("../apps/welcome/myasec-welcome.desktop", share / "applications/myasec-welcome.desktop")
copy("../apps/welcome/first-login.desktop", share / "myasec/welcome/first-login.desktop")
shutil.copyfile(mark, share / "myasec/tour/mark.svg")
copy(source.parent / "apps/tour/myasec-tour.desktop", share / "applications/myasec-tour.desktop")
write(root / "etc/sddm.conf.d/20-myasec.conf", "[Theme]\nCurrent=myasec\n")
for parent in (share / "calamares", root / "etc/calamares"):
    for desc in parent.glob("branding/default/branding.desc"):
        shutil.copyfile(mark, desc.parent / "mark.svg")

appname = share / "plasma/plasmoids/org.myasec.appname"
metadata(appname, "Plasma/Applet", "org.myasec.appname", "Myasec Application Name",
         {"X-Plasma-API-Minimum-Version": "6.0"})
copy("appname/main.qml", appname / "contents/ui/main.qml")

control = share / "plasma/plasmoids/org.myasec.control"
metadata(control, "Plasma/Applet", "org.myasec.control", "Myasec Control Center",
         {"X-Plasma-API-Minimum-Version": "6.0"})
for asset in (source / "control").iterdir():
    if asset.suffix in (".qml", ".svg"):
        copy(asset, control / "contents/ui" / asset.name)
# Measured under VirtualBox: the shell takes 12 s or more to quit, 0.2 s elsewhere. Do not hold the shutdown.
write(root / "usr/lib/systemd/user/plasma-plasmashell.service.d/10-myasec.conf", "[Service]\nTimeoutStopSec=5s\n")
write(root / "etc/xdg/krunnerrc", "[General]\nFreeFloating=true\nRetainPriorSearch=false\n")
copy("control/radios.py", share / "myasec/radios.py")
shutil.copytree(source / "credits", share / "licenses/myasec-desktop")
