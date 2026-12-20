"""Local hardware and NetworkManager summaries. Do not retain device identifiers."""
from functools import lru_cache
import os
from pathlib import Path
import shutil
import subprocess


def output(*argv):
    try:
        return subprocess.run(argv, capture_output=True, timeout=3, text=True,
                              env={**os.environ, "LC_ALL": "C"}).stdout.strip()
    except (OSError, subprocess.SubprocessError, UnicodeError):
        return ""


def hardware():
    def field(name, key):
        try:
            for line in Path(name).read_text().splitlines():
                if line.partition(":")[0].strip() == key:
                    return line.partition(":")[2].strip()
        except OSError:
            pass
        return ""
    cpu = field("/proc/cpuinfo", "model name")
    ram = field("/proc/meminfo", "MemTotal").partition(" ")[0]
    display = next((row.partition(": ")[2] for row in output("lspci").splitlines()
                    if any(t in row for t in ("VGA compatible controller", "Display controller", "3D controller"))), "")
    virt = output("systemd-detect-virt", "--vm")
    return dict(cpu=cpu, cores=os.cpu_count() or 1, ram=round(int(ram or 0) / 1048576, 1),
                disk=round(shutil.disk_usage("/").free / 1073741824, 1),
                gpu=display, vm=virt.upper() if virt != "none" else "")


def access_points(raw):
    """The signal precedes the SSID, so names containing ':' cannot shift fields."""
    strongest = {}
    for row in raw.decode(errors="replace").splitlines():
        signal, _, name = row.partition(":")
        if name.strip() and signal.isdecimal() and len(signal) <= 3 and int(signal) <= 100:
            strongest[name] = max(strongest.get(name, 0), int(signal))
    return [dict(name=name, signal=strongest[name])
            for name in sorted(strongest, key=strongest.get, reverse=True)]


@lru_cache(maxsize=2)
def keymap(layout):
    """Compile the two system XKB layouts once. No process-wide keyboard changes."""
    import ctypes as c
    try:
        lib = c.CDLL("libxkbcommon.so.0")
    except OSError:
        return {}
    ptr, uint = c.c_void_p, c.c_uint32
    def function(name, result, *args):
        f = getattr(lib, "xkb_" + name)
        f.argtypes, f.restype = args, result
        return f
    names = (c.c_char_p * 5)(None, None, layout.encode("ascii"), None, None)
    ctx = function("context_new", ptr, uint)(0)
    if not ctx:
        return {}
    mapping = function("keymap_new_from_names", ptr, ptr, ptr, uint)(ctx, names, 0)
    function("context_unref", None, ptr)(ctx)
    if not mapping:
        return {}
    get = function("keymap_key_get_syms_by_level", c.c_int, ptr, uint, uint, uint, c.POINTER(c.POINTER(uint)))
    utf32 = function("keysym_to_utf32", uint, uint)
    result = {}
    try:
        for code in range(9, 96):
            for level in range(4):
                symbols = c.POINTER(uint)()
                if get(mapping, code, 0, level, c.byref(symbols)) == 1:
                    point = utf32(symbols[0])
                    if point and chr(point).isprintable():
                        result[f"{code}:{level}"] = chr(point)
    finally:
        function("keymap_unref", None, ptr)(mapping)
    return result
