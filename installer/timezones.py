"""Redraws the time zone map of Calamares as dots. Runs on its sources, before the build.

Calamares draws bg.png, then one image per offset, and finds the offset of a city by looking for
the first image whose pixel is not empty there. Each new image keeps the outline of the original
as an invisible tint, so this search gives exactly the same answers.
"""
from pathlib import Path
import sys

from PIL import Image, ImageDraw

PAGE, LAND, CHOSEN, INK = (246, 247, 252), (190, 194, 212), (84, 68, 203), (36, 37, 59)
SIZE, STEP, RADIUS, ZOOM = (780, 340), 6.5, 2.4, 8


def is_land(pixel):
    red, _, blue = pixel[:3]
    return blue - red < 25


def is_country(pixel):
    """Countries of the zone are green, its strip of ocean is blue."""
    return pixel[3] > 60 and pixel[1] > pixel[2]


def grid(background):
    """Centres of the dots: enough land around each of them."""
    centres, row, y = [], 0, STEP / 2
    while y < SIZE[1]:
        x = STEP / 2 + row % 2 * STEP / 2
        while x < SIZE[0]:
            around = [(int(x + dx), int(y + dy)) for dx in (-2, 0, 2) for dy in (-2, 0, 2)]
            inside = [spot for spot in around if 0 <= spot[0] < SIZE[0] and 0 <= spot[1] < SIZE[1]]
            if sum(is_land(background.getpixel(spot)) for spot in inside) * 3 >= len(inside):
                centres.append((x, y))
            x += STEP
        row += 1
        y += STEP * 3 ** .5 / 2
    return centres


def stamp(centres):
    """Coverage of the dots, drawn large then reduced for smooth edges."""
    mask = Image.new("L", (SIZE[0] * ZOOM, SIZE[1] * ZOOM))
    draw = ImageDraw.Draw(mask)
    for x, y in centres:
        draw.ellipse([(v - RADIUS) * ZOOM for v in (x, y)] + [(v + RADIUS) * ZOOM for v in (x, y)], fill=255)
    return mask.resize(SIZE, Image.Resampling.BOX)


def redraw(folder):
    images = sorted(folder.glob("timezone_*.png"))
    background = Image.open(folder / "bg.png").convert("RGB")
    if len(images) != 37 or background.size != SIZE:
        raise SystemExit("Calamares changed its time zone images")
    centres = grid(background)
    page = Image.new("RGB", SIZE, PAGE)
    page.paste(LAND, mask=stamp(centres))
    for path in images:
        old = Image.open(path).convert("RGBA")
        if old.size != SIZE:
            raise SystemExit(f"Unexpected size: {path.name}")
        source = old.load()
        dots = stamp([(x, y) for x, y in centres if is_country(source[int(x), int(y)])]).load()
        merged = Image.new("RGBA", SIZE)
        target = merged.load()
        for x in range(SIZE[0]):
            for y in range(SIZE[1]):
                # QImage reads an empty pixel as 0. Any other value belongs to the zone, and only those.
                if source[x, y] != (0, 0, 0, 0):
                    target[x, y] = CHOSEN + (max(1, dots[x, y]),)
        merged.save(path)
    page.save(folder / "bg.png")
    pin = Image.new("RGBA", (16 * ZOOM, 16 * ZOOM), INK + (0,))
    draw = ImageDraw.Draw(pin)
    for radius, colour in ((7, INK), (4, (255, 255, 255))):
        draw.ellipse([(8 - radius) * ZOOM] * 2 + [(8 + radius) * ZOOM] * 2, fill=colour + (255,))
    pin.resize((16, 16), Image.Resampling.BOX).save(folder / "pin.png")


if __name__ == "__main__":
    redraw(Path(sys.argv[1]))
