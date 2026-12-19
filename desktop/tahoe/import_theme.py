"""Rebuild the offline asset bundle from three pinned local Git checkouts."""
from io import BytesIO
from pathlib import Path
import re
import subprocess
import sys
import tarfile

HERE = Path(__file__).resolve().parent
REVISIONS = {
    "MacTahoe-gtk-theme": "1e45e19f510edb8cde18fa84d6cd5319f60b086b",
    "MacTahoe-kde": "cbf6a1f71b591d143184855d62f6272ce533e7c3",
    "MacTahoe-icon-theme": "839848b9a8a38a92a6936e30c4abe35cc6f2546d",
}
APPS = ("file-manager", "terminal", "text-editor", "shotwell", "calc",
        "utilities-system-monitor", "theme-config", "preferences-system")
PLACES = ("folder", "folder-documents", "folder-download", "folder-images",
          "folder-music", "folder-videos", "folder-code", "folder-public",
          "folder-templates", "user-desktop", "user-home")


def read(project, path):
    return subprocess.check_output(["git", "-C", str(Path(sys.argv[1]) / project),
                                    "show", f"{REVISIONS[project]}:{path}"])


def bundle():
    gtk, kde, icons = REVISIONS
    files = {}
    for project, license_file in ((gtk, "COPYING"), (kde, "LICENSE"), (icons, "COPYING")):
        dest = HERE / project
        dest.mkdir(exist_ok=True)
        for doc in ([license_file] if project == gtk else [license_file, "AUTHORS"]):
            (dest / doc).write_bytes(read(project, doc))
    for variant in ("Light", "Dark"):
        theme = "MacTahoe-" + variant
        with tarfile.open(fileobj=BytesIO(read(gtk, f"release/{theme}.tar.xz"))) as src:
            for item in src:
                if not item.name.startswith((theme + "/gtk-3.0/", theme + "/gtk-4.0/")):
                    continue
                if Path(item.name).suffix in (".css", ".svg", ".png"):
                    # Resolve the upstream aliases in the archive, never on the host.
                    data = src.extractfile(item).read()
                    if "/gtk-3.0/" in item.name and item.name.endswith(".css"):
                        # The upstream release omits the Nautilus sidebar and thumbnail PNGs.
                        css = data.decode().replace('border-image: url("assets/thumbnail-frame.png") 3 3 6 4;',
                                                    'border-color: alpha(@theme_fg_color, 0.15);')
                        for state, alpha in (("hover", 0.07), ("active", 0.1), ("checked", 0.16)):
                            css = re.sub(r'background-image: -gtk-scaled\(url\("assets/sidebar-view-'
                                         + state + r'-200px[^;]+;',
                                         f'background-color: alpha(@theme_fg_color, {alpha}); border-radius: 8px;', css)
                        data = css.encode()
                    files["themes/" + item.name] = data
    for name in ("MacTahoe", "MacTahoeDark"):
        for suffix in ("kvconfig", "svg"):
            filename = f"Kvantum/MacTahoe/{name}.{suffix}"
            files[filename] = read(kde, filename)
    for name in APPS:
        files[f"icons/MacTahoe/apps/{name}.svg"] = read(icons, f"src/apps/scalable/{name}.svg")
    for color in ("blue", "orange", "purple"):
        for name in PLACES:
            stem = f"{color}-{name}.svg"
            files["icons/MacTahoe/places/" + stem] = read(icons, "src/places/scalable/" + stem)
    for name in ("user-trash", "user-trash-full"):
        files[f"icons/MacTahoe/places/{name}.svg"] = read(icons, f"src/places/scalable/{name}.svg")
    with tarfile.open(HERE / "assets.tar.xz", "w:xz", format=tarfile.USTAR_FORMAT) as out:
        for path, data in sorted(files.items()):
            info = tarfile.TarInfo(path)
            info.size = len(data)
            out.addfile(info, BytesIO(data))


if __name__ == "__main__":
    bundle()
