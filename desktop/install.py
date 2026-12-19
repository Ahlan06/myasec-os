"""Generate native KDE packages into the Archiso staging tree, never the host."""
import json
import glass
from pathlib import Path
import shutil
import sys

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
    info = {"KPlugin": {"Id": ident, "Name": name, "Version": "0.3.5",
                         "Authors": [{"Name": "Myasec OS"}], "License": "GPL-3.0-only",
                         "Icon": "myasec"}, "KPackageStructure": kind}
    info.update(extra or {})
    write(folder / "metadata.json", json.dumps(info, ensure_ascii=False, indent=2))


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
    glyphs = {
        "folder": "", "folder-documents": "M25 25h10l5 5v15H25z M34 25v6h6 M29 36h7m-7 4h7",
        "folder-download": "M32 25v15m-6-6 6 6 6-6M23 41v4h18v-4",
        "folder-pictures": "M21 27h22v17H21z M21 41l7-7 5 5 4-4 6 6 M37 31h1",
        "folder-music": "M28 41V29l12-3v12 M28 41a4 3 0 1 1-4-3h4 M40 38a4 3 0 1 1-4-3h4",
        "folder-videos": "M26 25l16 10-16 10z", "user-desktop": "M21 26h22v15H21z M32 41v4m-6 0h12",
        "user-home": "M21 35l11-10 11 10 M24 33v12h16V33 M30 45v-7h4v7",
        "folder-projects": "M24 28h16v14H24z M29 28v-3h6v3 M24 34h16",
        "folder-development": "M26 30l-6 5 6 5m12-10 6 5-6 5m-4-14-4 18"}
    for n, path in glyphs.items():
        write(places / (n+".svg"), svg(a,b, f"""<path fill="#{b}" d="M4 16q0-7 7-7h12q4 0 7 4l3 3h20q7 0 7 7v24H4Z"/>
<rect x="7" y="17" width="50" height="31" rx="5" fill="#ecf4ff"/>
<rect x="3" y="19" width="58" height="37" rx="7" fill="url(#t)" stroke="#{a}"/>
<path d="{path}" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>"""))
    write(apps / "myasec.svg",svg(a,b, """<path fill="url(#t)" d="M2 51 12 9 32 28 52 9 62 51 43 38 32 51 21 38Z"/>
<path fill="#fff" opacity=".36" d="M12 9 32 28V51L21 38ZM52 9 62 51 43 38Z"/>"""))
    for n, high, low, path in [
        ("kcalc","ffb844","f9611f","M17 23h10m-5-5v10m13-5h11M18 37l8 8m0-8-8 8m18-6h10m-10 5h10"),
        ("gwenview","ff6b95","943ae7","M15 45l13-17 8 10 5-6 9 13z M44 21a4 4 0 1 1-8 0 4 4 0 1 1 8 0"),
        ("utilities-terminal","34394c","080916","M16 21l12 11-12 11m17 0h15"),
        ("systemsettings","b4bacc","4b526b","M32 15v5m0 24v5M15 32h5m24 0h5M20 20l4 4m16 16 4 4m0-24-4 4M24 40l-4 4M44 32a12 12 0 1 1-24 0 12 12 0 1 1 24 0M36 32a4 4 0 1 1-8 0 4 4 0 1 1 8 0"),
        ("utilities-system-monitor","27dbc4","006c96","M12 33h11l5-13 8 25 6-12h10"),
        ("kate","51baff","2753d1","M24 23l-9 9 9 9m16-18 9 9-9 9m-5-23-6 28"),
        ("preferences-desktop-theme",a,b,"M16 42l9-21 7 10 7-10 9 21-10-6-6 7-6-7z")]:
        write(apps / (n+".svg"),svg(high, low, f"""<rect x="3" y="5" width="58" height="58" rx="17" fill="#06091b" opacity=".24"/>
<rect x="3" y="3" width="58" height="58" rx="17" fill="url(#t)" stroke="#fff" stroke-opacity=".38"/>
<path d="M5 25V20Q5 5 20 5H44Q59 5 59 20V27Q30 18 5 36Z" fill="#fff" opacity=".11"/>
<path d="{path}" stroke="white" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.3"/>"""))
    for alias, original in [("konsole","utilities-terminal"),("org.kde.konsole","utilities-terminal"),
                            ("org.kde.gwenview","gwenview"),("org.kde.kcalc","kcalc"),("accessories-calculator","kcalc"),
                            ("preferences-system","systemsettings"),("org.kde.kate","kate"),
                            ("plasma-systemmonitor","utilities-system-monitor")]:
        (apps / (alias+".svg")).symlink_to(original+".svg")
    for state in ("user-trash", "user-trash-full"):
        contents = '<rect x="20" y="11" width="24" height="31" rx="2" fill="#55b5ff" transform="rotate(-13 32 30)"/>' if state.endswith("full") else ""
        write(places / (state+".svg"), svg("ffffff","a3b2cc", f"""{contents}
<path d="M14 15h36l-4 38q-.5 4-5 4H23q-4 0-5-4Z" fill="url(#t)" stroke="#f8fbff" stroke-width="1.5"/>
<path d="M23 23l2 25m7-25v25m9-25-2 25" stroke="#71819c" opacity=".55" stroke-width="3" stroke-linecap="round"/>
<rect x="12" y="10" width="40" height="6" rx="3" fill="#eefaff"/>"""))
        (places / (state+"-symbolic.svg")).symlink_to(state+".svg")
    for n in ("system-file-manager", "org.kde.dolphin", "dolphin"):
        (apps / (n+".svg")).symlink_to("../places/folder.svg")


for name, label, colors, tint in [
    ("Eclipse", "Éclipse", ("232336","171829","f6f5ff","bbbad2","b29aff","30304a"),("b8a6ff","5942e4")),
    ("Azur", "Azur", ("e6f2ff","f9fcff","102940","4c647c","006dc6","d9ebff"),("61d5ff","0070e2")),
    ("Aurore", "Aurore", ("ffece4","fff9f5","421f2d","795461","ae3c4c","ffded5"),("ffb365","ec5259"))]:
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
widgetStyle=Breeze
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
font=Inter,10,-1,5,400,0,0,0,0,0
menuFont=Inter,10,-1,5,400,0,0,0,0,0
toolBarFont=Inter,10,-1,5,400,0,0,0,0,0
[WM]
activeFont=Inter,10,-1,5,600,0,0,0,0,0
[KDE]
LookAndFeelPackage=org.myasec.eclipse.desktop
DefaultDarkLookAndFeel=org.myasec.eclipse.desktop
DefaultLightLookAndFeel=org.myasec.azur.desktop
""")
