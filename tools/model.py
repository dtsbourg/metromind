"""Build stop-aligned runs and empty slots for the passenger ledger."""

from city import project
from pathlib import Path
import json
import sys
import gzip
from shapely.geometry import LineString, Point

trip, stops, times, shapes = json.load(open(sys.argv[1]))


def sec(clock):
    h, m, s = map(int, clock.split(":"))
    return h * 3600 + m * 60 + s


def index(d, k):
    return d.setdefault(k, len(d))


ids = {}
stations = []
for name, x, y, group in stops.values():
    i = index(ids, group)
    if i == len(stations):
        stations.append([name, [], [], set()])
    u, v = project(x, y)
    stations[i][1].append(u)
    stations[i][2].append(v)
station = lambda s: ids[stops[s][3]]
paths = []

curves = []
pathids = {}
patterns = []
lookup = {}
runs = []

errors = []
for key, seq in times.items():
    line, shape, route = trip[key]
    pi = index(pathids, (line, shape))
    if pi == len(paths):
        curve = LineString([project(*pt) for pt in shapes[shape]]).simplify(2.5)
        paths.append([line, [int(x) for pt in curve.coords for x in pt]])
        curves.append(curve)
    routeid = index(lookup, (pi, tuple(v[1] for v in seq)))
    if routeid == len(patterns):
        st = [station(v[1]) for v in seq]
        points = [Point(*project(*stops[v[1]][1:3])) for v in seq]
        curve = curves[pi]
        ds = [round(curve.project(p)) for p in points]
        if any(b <= a for a, b in zip(ds, ds[1:])):
            errors.append([line, shape, ds])
            # Snap each stop to the closest forward path segment in sequence.
            from shapely.ops import substring

            prev = -1
            for i, p in enumerate(points):
                offset = prev + 1
                rest = substring(curve, offset, curve.length)
                if rest.geom_type == "Point":
                    break
                ds[i] = round(offset + rest.project(p))
                prev = ds[i]
        patterns.append([pi, st, ds])
        for j in st:
            stations[j][3].add(line)
    data = []
    for n, (_, s, a, d, pick, drop) in enumerate(seq):
        data.extend([sec(a), sec(d), 0, 0])
    blocked = [i for i, v in enumerate(seq[:-1]) if v[4] == "1"]
    runs.append([routeid, data, blocked])
print("Re-snapped stop sequences", len(errors), str(errors[:3])[:500])
print(
    "Nonmonotone patterns",
    sum(any(b <= a for a, b in zip(ds, ds[1:])) for _, _, ds in patterns),
)
stations = [
    [n, round(sum(x) / len(x)), round(sum(y) / len(y)), sorted(ls)]
    for n, x, y, ls in stations
]
total = sum(sum(run[3::4]) for _, run, _ in runs)
print(len(runs), len(patterns), len(paths), len(stations), total)
result = dict(
    stations=stations,
    paths=paths,
    patterns=patterns,
    runs=sorted(runs, key=lambda r: r[1][1]),
    total=total,
    date="2026-12-15",
)
Path(sys.argv[2]).write_bytes(
    gzip.compress(
        json.dumps(result, separators=(",", ":")).encode(), compresslevel=6, mtime=0
    )
)
