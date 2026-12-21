"""Bundle the same local HTML, styles and scripts for Qt and a portable browser preview."""
import argparse
import base64
import json
from pathlib import Path

here = Path(__file__).resolve().parent
web = here / "web"


def render(config, wallpaper):
    config = {**config, "tools": json.loads((here / "tools.json").read_text())}
    return render_shell(config, wallpaper, (web / "app.js").read_text())


def render_shell(config, wallpaper, script, extra_css="", title="Myasec Toolbox"):
    """Serve the exact same frame, typography and icons to both applications."""
    css = (web / "style.css").read_text() + extra_css
    if wallpaper:
        png = base64.b64encode(wallpaper.read_bytes()).decode("ascii")
        css += '\n#desktop, .native.fallback #glass {background-image:url("data:image/png;base64,' + png + '")}'
    js = "\n".join([(web / "icons.js").read_text(), (web / "frame.js").read_text(), script])
    channel = '<script src="qrc:///qtwebchannel/qwebchannel.js"></script>' if config["native"] else ""
    return ((web / "index.html").read_text()
            .replace("Myasec Toolbox", title)
            .replace("/*STYLE*/", css).replace("/*APP*/", js)
            .replace("<!--CHANNEL-->", channel)
            .replace("/*CONFIG*/", json.dumps(config, ensure_ascii=False).replace("<", "\\u003c")))


def preview(target):
    repo = here.parents[1]
    groups = json.loads((repo / "packages/toolbox.json").read_text())
    html = render(dict(native=False, dark=True, french=True, live=True, page="cyber", groups=groups,
                       status=dict(selected=[], complete=[], missing=[], sizes=[0, 0])),
                  repo / "desktop/art/Eclipse.png")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(html, encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("target", type=Path)
    preview(parser.parse_args().target)
