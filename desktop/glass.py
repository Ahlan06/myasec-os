"""Generate Myasec's original KSvg frames for Plasma and Aurorae."""
from pathlib import Path


def save(path: Path, data: str):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(data, encoding="utf-8")


def svg(body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128">\n{body}</svg>\n'


def frame(prefix, color, radius, opacity=1, rim=0, shadow=0, margin=None):
    """Nine independent slices. Paint the shadow inside KWin's outside padding."""
    r = radius + shadow
    elements = []

    def part(label, content, transform=""):
        elements.append(f'<g id="{prefix}{label}" transform="{transform}">{content}</g>\n')

    def fill(tint, alpha):
        return f'fill="#{tint}" fill-opacity="{alpha}"'

    def rect(x, y, w, h, style):
        return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" {style}/>'

    def corner(inset, style):
        size = r - inset
        return f'<path d="M{inset} {r} A{size} {size} 0 0 1 {r} {inset} V{r}Z" {style}/>'

    face = fill(color, opacity)
    edge, arc = "", ""
    for i in range(shadow):
        shade = fill("060818", round(0.055 * (i + 1) / shadow, 4))
        edge += rect(0, i, 16, r-i, shade)
        arc += corner(i, shade)
    edge += rect(0, shadow, 16, radius, face)
    arc += corner(shadow, face)
    if rim:
        edge += rect(0, shadow, 16, 1, fill("ffffff", rim))
        # Filled quarter ring keeps slice bounds exact at fractional scales.
        arc += (f'<path d="M{shadow} {r} A{radius} {radius} 0 0 1 {r} {shadow} '
                f'v1 A{radius - 1} {radius - 1} 0 0 0 {shadow + 1} {r}Z" {fill("ffffff", rim)}/>')
    part("center", rect(0, 0, 16, 16, face))
    for label, angle in zip(("top", "right", "bottom", "left"), (0, 90, 180, 270)):
        part(label, edge, f"translate(64 64) rotate({angle})")
        if margin is not None:
            w, h = (16, margin) if angle % 180 == 0 else (margin, 16)
            part("hint-" + label + "-margin", rect(0, 0, w, h, fill("ff0066", 1)))
    for label, angle in zip(("topleft", "topright", "bottomright", "bottomleft"), (0, 90, 180, 270)):
        part(label, arc, f"translate(64 64) rotate({angle})")
    return "".join(elements)


def buttons(folder):
    glyphs = {
        "close": ("ff605c", "M6.5 6.5l5 5m0-5-5 5"),
        "minimize": ("ffbd44", "M5.5 9h7"),
        "maximize": ("30ce63", "M6 9V6h3m3 3v3H9"),
        "restore": ("30ce63", "M5 8h3V5m2 8v-3h3"),
    }
    for button, (tint, glyph) in glyphs.items():
        states = []
        for state in ("active", "inactive", "hover", "pressed", "deactivated"):
            color = "91929e" if state in ("inactive", "deactivated") else tint
            mark = ""
            if state in ("hover", "pressed"):
                mark = f'<path d="{glyph}" fill="none" stroke="#271e2b" stroke-linecap="round" stroke-width="1.5"/>'
            states.append(f'<g id="{state}-center"><rect width="18" height="18" fill-opacity="0"/>'
                          f'<circle cx="9" cy="9" r="7" fill="#{color}" stroke="#181022" stroke-opacity=".15"/>{mark}</g>')
        save(folder / (button + ".svg"), svg("\n".join(states)))


def decoration(share, theme, colors, rgb):
    window, _, text, muted, _, _ = colors
    folder = share / "aurorae/themes" / theme
    save(folder / "metadata.desktop", f"[Desktop Entry]\nName=Myasec • {theme[6:]}\nType=Service\n")
    save(folder / (theme + "rc"), f"""[General]
ActiveTextColor={rgb(text)}
InactiveTextColor={rgb(muted)}
TitleAlignment=Center
ButtonGroupHover=true
Animation=100
[Layout]
BorderLeft=0
BorderRight=0
BorderBottom=0
TitleHeight=24
TitleEdgeTop=6
TitleEdgeBottom=6
TitleEdgeLeft=12
TitleEdgeRight=12
TitleEdgeTopMaximized=4
TitleEdgeBottomMaximized=4
TitleEdgeLeftMaximized=10
TitleEdgeRightMaximized=10
ButtonWidth=18
ButtonHeight=18
ButtonSpacing=4
ButtonMarginTop=3
ButtonMarginTopMaximized=3
PaddingLeft=16
PaddingRight=16
PaddingTop=16
PaddingBottom=16
""")
    save(folder / "decoration.svg", svg(frame("decoration-", window, 13, rim=.2, shadow=16)
                                        + frame("decoration-maximized-", window, 1)))
    buttons(folder)


def panel(folder, dark):
    save(folder / "plasmarc", """[AdaptiveTransparency]
enabled=true
[BlurBehindEffect]
enabled=true
[ContrastEffect]
enabled=false
""")
    surface = "242424" if dark else "fbfbfc"
    for variant, alpha in (("", .58), ("translucent", .54), ("opaque", 1), ("solid", 1)):
        # KSvg's minimum panel height is twice the slice radius.
        body = frame("", surface, 14, alpha, .15 if dark else .55, margin=3)
        body += frame("mask-", "000000", 14)
        save(folder / variant / "widgets/panel-background.svg", svg(body))

    # Round floating popups as well as the dock. Keep their labels readable
    # when KWin cannot blur on a software-rendered display.
    for variant, alpha in (("", .94), ("solid", 1), ("opaque", 1)):
        popup = frame("", "1d1d30" if dark else "ebeff9", 23, alpha, .24 if dark else .8, margin=12)
        popup += frame("mask-", "000000", 23)
        save(folder / variant / "dialogs/background.svg", svg(popup))

    # Keep launchers clear. The small underline marks a running task.
    ink = "ffffff" if dark else "192542"
    tasks = ['<rect id="hint-stretch-borders" width="1" height="1"/>']
    for state, alpha in (("normal", .01), ("focus", .1), ("minimized", .01),
                         ("attention", .32), ("hover", .16), ("launcher-hover", .16), ("progress", .27)):
        tint = "ff9946" if state == "attention" else ink
        body = frame(state + "-", tint, 14, alpha, margin=4)
        if state in ("normal", "focus", "minimized"):
            strength = 1 if state == "focus" else .62
            start = body.index("</g>", body.index(f'id="{state}-bottom"'))
            body = (body[:start] + f'<rect x="6" y="1" width="4" height="3" rx="1.5" '
                    f'fill="#{ink}" fill-opacity="{strength}"/>' + body[start:])
        tasks.append(body)
    save(folder / "widgets/tasks.svg", svg("".join(tasks)))
