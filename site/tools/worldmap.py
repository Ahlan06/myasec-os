"""Writes src/data/world.json, the dots of the time zone map.

Run once, by hand: python3 worldmap.py <folder with the three Natural Earth files>
Land, countries and zone outlines: Natural Earth, public domain. Zone names and cities: tz database, public domain.
Offsets are not stored. The browser knows the current rules, daylight saving time included.
"""
from datetime import datetime
import json
import math
from pathlib import Path
import re
import sys
from zoneinfo import ZoneInfo

from shapely import STRtree
from shapely.geometry import Point, shape

SOURCE = Path(sys.argv[1])
WIDTH, STEP, TOP, BOTTOM = 1000, 7.8, 78, -56
COLUMNS = int(WIDTH / STEP)


def project(lon, lat):
    # Miller: familiar shapes, without the huge poles of Mercator.
    y = 1.25 * math.log(math.tan(math.pi / 4 + 0.4 * math.radians(lat)))
    return (lon + 169) % 360 / 360 * WIDTH, (LIMIT - y) / (2 * math.pi) * WIDTH


def unproject(x, y):
    lon = (x / WIDTH * 360 - 169 + 180) % 360 - 180
    lat = math.degrees((math.atan(math.exp((LIMIT - y / WIDTH * 2 * math.pi) / 1.25)) - math.pi / 4) / 0.4)
    return lon, lat


LIMIT = 1.25 * math.log(math.tan(math.pi / 4 + 0.4 * math.radians(TOP)))
HEIGHT = project(0, BOTTOM)[1]


def features(name):
    items = json.loads((SOURCE / f"ne_{name}.geojson").read_text())["features"]
    return [(shape(item["geometry"]).buffer(0), item["properties"]) for item in items]


def degrees(text):
    sign, digits = text[0], text[1:]
    size = 3 if len(digits) in (5, 7) else 2
    return (1 if sign == "+" else -1) * (int(digits[:size]) + int(digits[size:size + 2]) / 60)


cities, by_country = {}, {}
for line in Path("/usr/share/zoneinfo/zone.tab").read_text().splitlines():
    if line and not line.startswith("#"):
        code, where, name = line.split("\t")[:3]
        lat, lon = re.fullmatch(r"([+-]\d+)([+-]\d+)", where).groups()
        cities[name] = (degrees(lon), degrees(lat))
        by_country.setdefault(code, []).append(name)

winter, summer = datetime(2026, 1, 15), datetime(2026, 7, 15)
standard = {name: min(ZoneInfo(name).utcoffset(day).total_seconds() / 3600 for day in (winter, summer)) for name in cities}

land = features("50m_land")
countries = features("50m_admin_0_countries")
outlines = features("10m_time_zones")
trees = [STRtree([geometry for geometry, _ in layer]) for layer in (land, countries, outlines)]


def zone(point):
    near = countries[int(trees[1].nearest(point))][1]
    names = next((by_country[near[key]] for key in ("ISO_A2", "ISO_A2_EH", "WB_A2") if near.get(key) in by_country), None)
    if not names:
        names = list(cities)
    inside = [outlines[int(i)][1]["zone"] for i in trees[2].query(point, predicate="within")]
    same = [name for name in names if standard[name] in inside]
    scale = math.cos(math.radians(point.y))
    return min(same or names, key=lambda name: math.hypot((cities[name][0] - point.x) * scale, cities[name][1] - point.y))


dots = {}
row, y = 0, STEP / 2
while y < HEIGHT:
    for column in range(COLUMNS):
        point = Point(unproject(STEP / 2 + (row % 2) * STEP / 2 + column * STEP, y))
        # Count the coast around the dot too, or narrow countries and islands disappear.
        if len(trees[0].query(point, predicate="dwithin", distance=0.75)):
            dots.setdefault(zone(point), []).append(row * COLUMNS + column)
    row += 1
    y += STEP * math.sqrt(3) / 2

data = {"width": WIDTH, "height": round(HEIGHT), "step": STEP, "columns": COLUMNS, "zones": {
    # [city x, city y, dots…]. Each dot is its distance from the previous one, counted row by row.
    name: [round(v) for v in project(*cities[name])] + [b - a for a, b in zip([0] + dots.get(name, []), dots.get(name, []))]
    for name in sorted(cities) if BOTTOM < cities[name][1] < TOP}}
out = Path(__file__).parents[1] / "src/data/world.json"
out.write_text(json.dumps(data, separators=(",", ":")) + "\n")
print(len(data["zones"]), "zones,", sum(map(len, dots.values())), "dots,", out.stat().st_size, "bytes, height", data["height"])
