"""Optional re-export of Natural Earth 1:50m geographic data for the full atlas.
Supply a folder with ne_50m_land.json and ne_50m_rivers_lake_centerlines.json
(GeoJSON) as well as SR_50M.tif from Natural Earth's shaded relief archive.
These are geographic layers only. They express no political boundaries.
"""
from pathlib import Path
import json
import subprocess
import sys

home = Path(__file__).resolve().parents[3]
west, south, east, north = 54, -6, 158, 72


def crop(poly):
    for axis, edge, direction in [(0, west, 1), (1, south, 1), (0, east, -1), (1, north, -1)]:
        if not poly:
            break
        bank, previous = [], poly[-1]
        for point in poly:
            inside = (point[axis] - edge) * direction >= 0
            if inside != ((previous[axis] - edge) * direction >= 0):
                r = (edge - previous[axis]) / (point[axis] - previous[axis])
                bank.append([x + r * (y - x) for x, y in zip(previous, point)])
            if inside:
                bank.append(point)
            previous = point
        poly = bank
    return poly


def pack(row):
    return [[round(x, 3), round(y, 3)] for x, y in row]


def rebuild(src):
    def features(name):
        for item in json.loads((src / ('ne_50m_' + name + '.json')).read_text())['features']:
            geo = item['geometry']
            parts = geo['coordinates'] if geo['type'].startswith('Multi') else [geo['coordinates']]
            for part in parts:
                yield part, item['properties'].get('scalerank', 5)
    land, rivers = [], []
    for polygon, _ in features('land'):
        clipped = crop(polygon[0])
        if len(clipped) > 3:
            land.append(pack(clipped))
    for line, rank in features('rivers_lake_centerlines'):
        segment = []
        for x, y in line + [[-180, -90]]:
            if west < x < east and south < y < north:
                segment.append([x, y])
            else:
                if len(segment) > 1:
                    rivers.append([rank, pack(segment)])
                segment = []
    body = dict(bounds=[west, south, east, north], land=land, rivers=rivers)
    (home / 'docs/reader/terrain.json').write_text(json.dumps(body, separators=(',', ':')) + '\n')
    # SR_50M is a 30-pixel-per-degree geographic raster, top-left at 180W 90N.
    shape = f'{(east-west)*30}x{(north-south)*30}+{(west+180)*30}+{(90-north)*30}'
    subprocess.run(['magick', '-quiet', src / 'SR_50M.tif', '-crop', shape, '+repage', '-strip',
                    '-quality', '87', home / 'docs/art/relief.webp'], check=True)


if __name__ == '__main__':
    rebuild(Path(sys.argv[1]))
