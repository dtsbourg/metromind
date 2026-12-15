"""Assemble projected map layers from OpenFreeMap vector tiles. Units are metres."""

import json
import sys
import gzip
import collections
from pathlib import Path
from concurrent.futures import ProcessPoolExecutor
import numpy as np
import mapbox_vector_tile as m
import shapely
import mapbox_earcut as ear
from shapely.geometry import shape, box
from math import asinh, cos, pi, radians, tan

scale = 6371000 * cos(radians(48.86))


def project(lon, lat):
    return [
        round(scale * radians(lon - 2.35)),
        round(scale * (asinh(tan(radians(48.86))) - asinh(tan(radians(lat))))),
    ]


def parts(g):
    if g.is_empty:
        return
    if g.geom_type in ["Polygon", "LineString"]:
        yield g
    elif hasattr(g, "geoms"):
        for c in g.geoms:
            yield from parts(c)


def process(file):
    z, x, y = map(int, file.stem.split("-"))
    step = 2 * pi * scale / 2**z
    ox = step * x - scale * radians(182.35)
    oy = step * y - scale * (pi - asinh(tan(radians(48.86))))
    data = m.decode(file.read_bytes(), default_options={"y_coord_down": True})
    out = collections.defaultdict(list)
    tile = box(0, 0, 4096, 4096)

    def coords(seq):
        a = np.asarray(seq)
        return np.rint(a * step / 4096 + [ox, oy]).astype("int32")

    for layer in [
        "building",
        "landcover",
        "landuse",
        "water",
        "waterway",
        "transportation",
        "place",
    ]:
        if layer == "building" and z != 14:
            continue
        for f in data.get(layer, {}).get("features", []):
            p = f["properties"]
            kind = p.get("class", "")
            g = f["geometry"]
            if layer == "place":
                if z == 9 and kind in ["city", "town"] and g["type"] == "Point":
                    out["places"].append(
                        [p.get("name", ""), *coords(g["coordinates"]).tolist()]
                    )
                continue
            if layer == "building":
                if p.get("render_min_height", 0) > 3:
                    continue
                h = round(min(225, p.get("render_height") or 12))
                if h < 4:
                    continue
                raw = (
                    g["coordinates"]
                    if g["type"] == "MultiPolygon"
                    else [g["coordinates"]]
                )
                for rings in raw:
                    b = shapely.Polygon(rings[0])
                    if b.area * (step / 4096) ** 2 < 125:
                        continue
                    u, v = b.centroid.coords[0]
                    if not (0 <= u < 4096 and 0 <= v < 4096):
                        continue
                    a = (
                        coords(
                            b.simplify(
                                2.3 * 4096 / step, preserve_topology=True
                            ).exterior.coords[:-1]
                        )
                        if b.is_valid
                        else []
                    )
                    if len(a) >= 3:
                        out["build"].append([h, *a.ravel().tolist()])
                continue
            if layer == "water":
                key = "water"
            elif layer == "waterway":
                if kind not in ["river", "canal"]:
                    continue
                key = "river"
            elif layer in ["landcover", "landuse"]:
                if kind in [
                    "wood",
                    "forest",
                    "grass",
                    "park",
                    "recreation_ground",
                    "cemetery",
                    "garden",
                ]:
                    key = "park"
                elif z <= 12 and kind in ["residential", "commercial", "industrial"]:
                    key = "urban"
                else:
                    continue
            else:
                if p.get("brunnel") == "tunnel":
                    continue
                if kind not in [
                    "motorway",
                    "trunk",
                    "primary",
                    "secondary",
                    "tertiary",
                    "minor",
                    "residential",
                    "service",
                    "unclassified",
                    "path",
                    "track",
                ]:
                    continue
                if p.get("brunnel") == "bridge":
                    key = "bridge"
                elif kind in ["motorway", "primary", "trunk", "secondary", "tertiary"]:
                    key = "main"
                elif z == 14 and kind not in ["path", "track", "service"]:
                    key = "road"
                else:
                    continue
            try:
                obj = shape(g)
                if not obj.is_valid:
                    obj = shapely.make_valid(obj)
                if not tile.contains(obj):
                    obj = tile.intersection(obj)
                obj = obj.simplify(({14: 2, 12: 7, 9: 48}[z]) * 4096 / step)
                for b in parts(obj):
                    if b.geom_type == "LineString":
                        if key in ["water", "park", "urban"]:
                            continue
                        a = coords(b.coords)
                        if len(a) > 1:
                            out[key].append(a.ravel().tolist())
                    elif key in ["water", "park", "urban"]:
                        if (
                            b.area * (step / 4096) ** 2
                            < {9: 20000, 12: 1000, 14: 140}[z]
                        ):
                            continue
                        seq = [
                            coords(r.coords[:-1]) for r in [b.exterior, *b.interiors]
                        ]
                        a = np.concatenate(seq)
                        ind = ear.triangulate_int32(
                            a, np.cumsum([len(r) for r in seq], dtype=np.uint32)
                        )
                        out[key].append([a.ravel().tolist(), ind.tolist()])
            except (ValueError, shapely.errors.GEOSException):
                continue
    return z, out


if __name__ == "__main__":
    root = Path(sys.argv[1])
    dest = Path(sys.argv[2])
    scenes = collections.defaultdict(lambda: collections.defaultdict(list))
    with ProcessPoolExecutor(5) as pool:
        for z, d in pool.map(process, sorted(root.glob("*.pbf"))):
            for k, v in d.items():
                scenes[z][k].extend(v)
    for z, d in scenes.items():
        print(z, {k: len(v) for k, v in d.items()})
        (dest / f"city{z}.bin").write_bytes(
            gzip.compress(
                json.dumps(d, separators=(",", ":")).encode(), compresslevel=5, mtime=0
            )
        )
