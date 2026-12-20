"""One-shot GTK 3 appearance selector for the Myasec Plasma session."""
import colorsys
import locale
from pathlib import Path
import subprocess
import sys

from gi.repository import Gio

THEMES = {"Eclipse": "Éclipse", "Azur": "Azur", "Aurore": "Aurore"}


ACCENTS = {"Eclipse": "#0068d6", "Azur": "#006fcf", "Aurore": "#b23951"}


def shade(color, factor):
    # Adapted from kayozxo/GNOME-macOS-Tahoe, generate_accent_variants.py.
    # Copyright (c) 2025 Kayozxo, MIT. See desktop/credits/GNOME-Tahoe-MIT.
    rgb = bytes.fromhex(color[1:])
    h, s, v = colorsys.rgb_to_hsv(*(channel / 255 for channel in rgb))
    adjusted = colorsys.hsv_to_rgb(h, s, min(1.0, v * factor))
    return "#" + bytes(round(channel * 255) for channel in adjusted).hex()


def apply(name, wallpaper=True):
    if name not in THEMES:
        raise ValueError(name)
    package = "org.myasec." + name.lower() + ".desktop"
    subprocess.run(["plasma-apply-lookandfeel", "--apply", package], check=True, timeout=30)
    gtk = Gio.Settings.new("org.gnome.desktop.interface")
    dark = name == "Eclipse"
    if not gtk.set_string("gtk-theme", "MacTahoe-Dark" if dark else "MacTahoe-Light"):
        raise RuntimeError("Cannot set GTK theme")
    if not gtk.set_string("color-scheme", "prefer-dark" if dark else "prefer-light"):
        raise RuntimeError("Cannot set GTK color scheme")
    Gio.Settings.sync()
    if wallpaper:
        image = f"/usr/share/wallpapers/Myasec{name}/contents/images/1672x941.png"
        subprocess.run(["plasma-apply-wallpaperimage", image], check=True, timeout=30)


def show():
    import gi
    gi.require_version("Gtk", "3.0")
    from gi.repository import Gtk, Gdk, GLib

    GLib.set_prgname("org.myasec.appearance")
    fr = (locale.getlocale()[0] or "").startswith("fr")
    title = "Apparence Myasec" if fr else "Myasec Appearance"
    window = Gtk.Window(title=title, icon_name="org.myasec.appearance")
    window.connect("destroy", Gtk.main_quit)
    bar = Gtk.HeaderBar(title=title, show_close_button=True)
    bar.set_decoration_layout("close,minimize,maximize:")
    window.set_titlebar(bar)
    css = """
    .heading { font-size: 21px; font-weight: 600; }
    .card { padding: 5px; background: transparent; border: 2px solid transparent;
            border-radius: 17px; box-shadow: none; }
    .card:hover { background-color: alpha(@theme_fg_color, 0.075); }
    .card:checked { border-color: @theme_selected_bg_color; }
    .card label { font-weight: 600; margin: 3px 0; color: @theme_fg_color; }
    .card label.variant { font-size: 12px; font-weight: 400; color: alpha(@theme_fg_color, 0.8); margin: 0 0 4px; }
    .option { background-color: alpha(@theme_fg_color, 0.06); padding: 11px 15px; border-radius: 13px; }
    .preview { border-radius: 11px; background-size: cover; background-position: center; }
    .apply { padding: 6px 24px; }
    """
    body = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=18, border_width=26)
    window.add(body)
    heading = Gtk.Label(label="Thème du bureau" if fr else "Desktop theme", xalign=0)
    heading.get_style_context().add_class("heading")
    body.pack_start(heading, False, False, 0)
    cards = Gtk.Box(spacing=10, homogeneous=True)
    body.pack_start(cards, True, True, 0)
    current = subprocess.check_output(["kreadconfig6", "--file", "kdeglobals",
                                       "--group", "KDE", "--key", "LookAndFeelPackage"], text=True).strip()
    options = {}
    group = None
    for key, label in THEMES.items():
        card = Gtk.RadioButton.new_from_widget(group)
        group = card
        card.set_mode(False)
        card.get_style_context().add_class("card")
        card.get_accessible().set_name(label)
        content = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=5)
        thumb = Gtk.Box()
        thumb.set_size_request(192, 108)
        thumb.set_name(key)
        thumb.get_style_context().add_class("preview")
        uri = Path(__file__).resolve().with_name(key + "-preview.png").as_uri()
        css += f'#{key} {{ background-image: url("{uri}"); }}\n'
        content.pack_start(thumb, True, True, 0)
        content.pack_start(Gtk.Label(label=label), False, False, 0)
        variant = ("Sombre" if fr else "Dark") if key == "Eclipse" else ("Clair" if fr else "Light")
        variant_label = Gtk.Label(label=variant)
        variant_label.get_style_context().add_class("variant")
        content.pack_start(variant_label, False, False, 0)
        card.add(content)
        if current == f"org.myasec.{key.lower()}.desktop":
            card.set_active(True)
        cards.pack_start(card, True, True, 0)
        options[key] = card
    line = Gtk.Box(spacing=15)
    line.get_style_context().add_class("option")
    label = "Changer aussi le fond d’écran" if fr else "Also change the wallpaper"
    line.pack_start(Gtk.Label(label=label, xalign=0), True, True, 0)
    paper = Gtk.Switch(active=True, valign=Gtk.Align.CENTER)
    paper.get_accessible().set_name(label)
    line.pack_end(paper, False, False, 0)
    body.pack_start(line, False, False, 0)
    footer = Gtk.Box(spacing=12)
    settings = Gtk.Button(label="Thèmes globaux KDE" if fr else "KDE Global Themes")
    settings.connect("clicked", lambda _: subprocess.Popen(["systemsettings", "kcm_lookandfeel"]))
    footer.pack_start(settings, False, False, 0)
    confirm = Gtk.Button(label="Appliquer" if fr else "Apply", can_default=True)
    confirm.get_style_context().add_class("suggested-action")
    confirm.get_style_context().add_class("apply")
    footer.pack_end(confirm, False, False, 0)
    body.pack_start(footer, False, False, 0)

    def commit(_button):
        selected = next(name for name, button in options.items() if button.get_active())
        try:
            apply(selected, paper.get_active())
        except (OSError, RuntimeError, subprocess.SubprocessError) as error:
            message = Gtk.MessageDialog(transient_for=window, modal=True,
                                        message_type=Gtk.MessageType.ERROR,
                                        buttons=Gtk.ButtonsType.CLOSE, text=str(error))
            message.run()
            message.destroy()
            return
        window.destroy()

    provider = Gtk.CssProvider()

    def update_accent(*_):
        key = next((name for name, card in options.items() if card.get_active()), None)
        if not key:
            return
        color = ACCENTS[key]
        accent = f"""
        .card:checked {{ border-color: {shade(color, 1.33)}; }}
        .apply, switch:checked {{ background-image: none; background-color: {color}; color: white; }}
        .apply:hover {{ background-color: {shade(color, 1.10)}; }}
        .apply:active {{ background-color: {shade(color, .90)}; }}
        """
        provider.load_from_data((css + accent).encode())

    for card in options.values():
        card.connect("toggled", update_accent)
    update_accent()
    Gtk.StyleContext.add_provider_for_screen(Gdk.Screen.get_default(), provider,
                                             Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION)
    confirm.connect("clicked", commit)
    window.set_default(confirm)
    window.show_all()
    Gtk.main()


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "--apply":
        apply(sys.argv[2])
    else:
        show()
