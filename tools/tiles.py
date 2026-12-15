"""Download the bounded set of OpenFreeMap tiles used by this scene."""

from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from math import asinh, tan, radians, pi
import subprocess
import sys

root = Path(sys.argv[1])
root.mkdir(exist_ok=True)


def tile(lon, lat, z):
    return int((lon + 180) / 360 * 2**z), int(
        (1 - asinh(tan(radians(lat))) / pi) * 2 ** (z - 1)
    )


def fetch(ijk):
    z, x, y = ijk
    file = root / f"{z}-{x}-{y}.pbf"
    if file.is_file():
        return
    subprocess.run(
        [
            "curl",
            "--retry",
            "2",
            "--compressed",
            "-fsSL",
            f"https://tiles.openfreemap.org/planet/20261122_124456_pt/{z}/{x}/{y}.pbf",
            "-o",
            str(file),
        ],
        check=True,
    )


tiles = []
for z, left, top, right, bottom in [
    (14, 2.222, 48.916, 2.44, 48.807),
    (12, 2.09, 49.01, 2.61, 48.69),
    (9, 1.10, 49.49, 3.58, 47.90),
]:
    x, y = tile(left, top, z)
    u, v = tile(right, bottom, z)
    print(z, (u - x + 1) * (v - y + 1))
    tiles.extend((z, i, j) for i in range(x, u + 1) for j in range(y, v + 1))
with ThreadPoolExecutor(4) as pool:
    list(pool.map(fetch, tiles))
