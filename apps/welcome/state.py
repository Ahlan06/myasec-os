"""Per-user setup journal. Step names remain stable when routes change."""
import json
import os
from pathlib import Path
import re
import tempfile
from functools import lru_cache
from zoneinfo import available_timezones

THEMES = ("Eclipse", "Azur", "Aurore")
ROUTES = {
    "express": ["mode", "basics", "profiles", "theme", "review"],
    "custom": ["mode", "basics", "access", "region", "network", "hardware",
               "profiles", "theme", "privacy", "review"],
}
LEGACY = ("basics", "basics", "network", "theme", "profiles", "review")
ADVANCED = dict(large=False, contrast=False, motion=False, zone="", region="", remember=False)


@lru_cache(maxsize=1)
def zones():
    return sorted(name for name in available_timezones()
                  if re.fullmatch(r"[a-zA-Z0-9_+-]+(?:/[a-zA-Z0-9_+-]+)*", name)
                  and name not in ("localtime", "Factory"))


def checked(values, catalog):
    page, french = values["page"], values["french"]
    keyboard, theme, profiles = values["keyboard"], values["theme"], values["profiles"]
    mode = values.get("mode")
    if mode is None and type(page) is int and 0 <= page < len(LEGACY):
        # A 0.5 draft must resume on the equivalent page, even after reordering.
        mode, page = "custom", LEGACY[page]
    if (mode not in ROUTES or page not in ROUTES[mode] or type(french) is not bool
            or keyboard not in ("us", "fr", "keep") or theme not in (*THEMES, "keep")
            or not isinstance(profiles, list) or not all(isinstance(p, str) and p in catalog for p in profiles)):
        raise ValueError("Invalid setup preferences")
    record = dict(mode=mode, page=page, french=french, keyboard=keyboard,
                  theme=theme, profiles=list(dict.fromkeys(profiles)))
    if mode == "custom":
        extra = {key: values.get(key, default) for key, default in ADVANCED.items()}
        if (any(type(extra[key]) is not bool for key in ("large", "contrast", "motion", "remember"))
                or extra["region"] not in ("", "fr_FR", "en_US")
                or (extra["zone"] not in ("", "system") and extra["zone"] not in zones())):
            raise ValueError("Invalid custom preferences")
        record.update(extra)
    return record


def read(path, catalog):
    try:
        record = json.loads(path.read_text())
        if record == {"status": "done"}:
            return record
        if record["status"] in ("draft", "later", "done"):
            return dict(status=record["status"], **checked(record, catalog))
    except (OSError, KeyError, TypeError, ValueError):
        pass
    return {}


def atomic_write(path, text):
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", dir=path.parent, delete=False) as f:
        tmp = Path(f.name)
        try:
            f.write(text)
            f.flush()
            os.fsync(f.fileno())
            os.replace(tmp, path)
        finally:
            tmp.unlink(missing_ok=True)


def save(path, values, catalog, status):
    if status not in ("draft", "later", "done"):
        raise ValueError("Invalid setup state")
    record = checked(values, catalog)
    if status == "done" and not record.get("remember"):
        record = {}
    atomic_write(path, json.dumps(dict(status=status, **record), sort_keys=True))


def set_zone(config, zone):
    # Plasma sources user environment files before launching the desktop.
    # This file belongs to Welcome and never takes arbitrary shell input.
    if not zone:
        return
    path = config / "plasma-workspace/env/90-myasec-timezone.sh"
    if zone == "system":
        path.unlink(missing_ok=True)
    elif zone in zones():
        atomic_write(path, "export TZ='" + zone + "'\n")
    else:
        raise ValueError("Invalid time zone")


def preferences(values, system=""):
    """KConfig entries for the next Plasma login, never the system-wide greeter.

    `system` is the session's LANG. A language other than French or English was
    chosen in the installer and is left alone.
    """
    entries = []
    if not system or system.split("_")[0].split(".")[0] in ("en", "fr", "C", "POSIX"):
        lang = "fr_FR.UTF-8" if values["french"] else "en_US.UTF-8"
        entries = [("plasma-localerc", "Formats", "LANG", lang),
                   ("plasma-localerc", "Translations", "LANGUAGE", "fr:en" if values["french"] else "en")]
    if values["keyboard"] != "keep":
        entries += [("kxkbrc", "Layout", key, value) for key, value in (
            ("LayoutList", values["keyboard"]), ("VariantList", ""), ("DisplayNames", ""))]
    if values["mode"] == "custom" and values["region"]:
        entries += [("plasma-localerc", "Formats", key, values["region"] + ".UTF-8")
                    for key in ("LC_TIME", "LC_NUMERIC", "LC_MONETARY")]
    return entries
