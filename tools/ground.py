"""Rasterize the vector ground layer once, leaving 3D footprints separate."""

from PIL import Image, ImageDraw
from pathlib import Path
import json
import gzip
import sys

src, dest = map(Path, sys.argv[1:])
for z, x0, y0, step, w, h in [
    (14, -10200, -7800, 3, 6000, 5000),
    (12, -24000, -20000, 10, 4800, 4000),
    (9, -150000, -110000, 62.5, 4800, 4000),
]:
    data = json.loads(gzip.decompress((src / f"city{z}.bin").read_bytes()))
    img = Image.new("RGB", (w, h), "#f3eedb" if z == 14 else "#f6f3e7")
    d = ImageDraw.Draw(img)

    def pts(row, x=0, y=0):
        return [
            ((a + x - x0) / step, (b + y - y0) / step)
            for a, b in zip(row[::2], row[1::2])
        ]

    def polygons(key, color):
        for vertices, idx in data.get(key, []):
            p = pts(vertices)
            for i in range(0, len(idx), 3):
                d.polygon([p[k] for k in idx[i : i + 3]], color)

    def line(key, color, width):
        for p in data.get(key, []):
            d.line(pts(p), color, max(1, round(width / step)))

    polygons("urban", "#eae6d9")
    polygons("park", "#aaca88" if z == 14 else "#bad696")
    line("road", "#fffef5", 12)
    line("main", "#fffef6", 24)
    line("river", "#76bfcf", 28)
    polygons("water", "#72c5d6")
    line("bridge", "#85999a", 25)
    line("bridge", "#fffef3", 17)
    if z == 14:
        d = ImageDraw.Draw(img, "RGBA")
        for ht, *p in data["build"]:
            t = max(10, ht) * 1.15
            d.polygon(pts(p, t, -t * 0.53), (60, 83, 97, 32))
        for ht, *p in data["build"]:
            d.polygon(pts(p), (209, 206, 195, 118))
        (dest / "blocks.bin").write_bytes(
            gzip.compress(
                json.dumps({"build": data["build"]}, separators=(",", ":")).encode(),
                compresslevel=5,
                mtime=0,
            )
        )
    img.save(dest / f"ground{z}.webp", quality=86, method=3)
