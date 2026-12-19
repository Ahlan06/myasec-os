"""One fixed package selection shared by Archiso, Toolbox and the installer."""
import json
from pathlib import Path
import re


def load(path):
    data = json.loads(path.read_text())
    if set(data) != {"base", "profiles"}:
        raise ValueError("Invalid catalog")
    for groups in data.values():
        for key, names in groups.items():
            if (not re.fullmatch("[a-z]+", key) or not names or len(set(names)) != len(names)
                    or not all(re.fullmatch(r"[a-z0-9][a-z0-9.+_-]*", p) for p in names)):
                raise ValueError(key)
    if not data["base"].keys() <= data["profiles"].keys():
        raise ValueError("Unknown group")
    return data


def resolve(groups, keys):
    if not keys or not set(keys) <= groups.keys():
        raise ValueError("Choose known profiles")
    return sorted({package for key in keys for package in groups[key]})
