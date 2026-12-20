"""Small, per-user setup journal. Only named preferences survive an interruption."""
import json
import os
from pathlib import Path
import tempfile

THEMES = ("Eclipse", "Azur", "Aurore")
LAST = 5


def checked(values, catalog):
    page, french = values["page"], values["french"]
    keyboard, theme, profiles = values["keyboard"], values["theme"], values["profiles"]
    if (type(page) is not int or not 0 <= page <= LAST or type(french) is not bool
            or keyboard not in ("us", "fr", "keep") or theme not in (*THEMES, "keep")
            or not isinstance(profiles, list) or not all(isinstance(p, str) and p in catalog for p in profiles)):
        raise ValueError("Invalid setup preferences")
    return dict(page=page, french=french, keyboard=keyboard, theme=theme, profiles=sorted(set(profiles)))


def read(path, catalog):
    try:
        record = json.loads(path.read_text())
        if record["status"] in ("draft", "later", "done"):
            return dict(status=record["status"], **checked(record, catalog))
    except (OSError, KeyError, TypeError, ValueError):
        pass
    return {}


def save(path, values, catalog, status):
    if status not in ("draft", "later", "done"):
        raise ValueError("Invalid setup state")
    record = dict(status=status, **checked(values, catalog))
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", dir=path.parent, delete=False) as f:
        tmp = Path(f.name)
        try:
            json.dump(record, f, sort_keys=True)
            f.flush()
            os.fsync(f.fileno())
            os.replace(tmp, path)
        finally:
            tmp.unlink(missing_ok=True)


def preferences(values):
    """KConfig entries for the next Plasma login, never the system-wide greeter."""
    lang = "fr_FR.UTF-8" if values["french"] else "en_US.UTF-8"
    entries = [("plasma-localerc", "Formats", "LANG", lang),
               ("plasma-localerc", "Translations", "LANGUAGE", "fr:en" if values["french"] else "en")]
    if values["keyboard"] != "keep":
        entries += [("kxkbrc", "Layout", key, value) for key, value in (
            ("LayoutList", values["keyboard"]), ("VariantList", ""), ("DisplayNames", ""))]
    return entries
