import sys
import io
import zipfile
import csv
import collections
import json

z = zipfile.ZipFile(sys.argv[1])


def rows(f):
    return csv.DictReader(io.TextIOWrapper(z.open(f + ".txt"), encoding="utf-8-sig"))


date = "20261215"
svc = {
    r["service_id"]
    for r in rows("calendar")
    if r["start_date"] <= date <= r["end_date"] and r["tuesday"] == "1"
}
for r in rows("calendar_dates"):
    if r["date"] == date:
        (svc.add if r["exception_type"] == "1" else svc.discard)(r["service_id"])
routes = {
    r["route_id"]: (
        "M" + r["route_short_name"] if r["route_type"] == "1" else r["route_short_name"]
    )
    for r in rows("routes")
    if r["route_type"] in ("1", "2")
}
trip = {
    r["trip_id"]: (routes[r["route_id"]], r["shape_id"], r["route_id"])
    for r in rows("trips")
    if r["route_id"] in routes and r["service_id"] in svc
}
print(collections.Counter(v[0] for v in trip.values()), flush=True)
stops = {
    r["stop_id"]: (
        r["stop_name"],
        round(float(r["stop_lon"]), 6),
        round(float(r["stop_lat"]), 6),
        r["parent_station"],
    )
    for r in rows("stops")
    if r["stop_lon"]
}
times = collections.defaultdict(list)
for row in z.open("stop_times.txt"):
    t = row.split(b",", 1)[0].decode()
    if t in trip:
        r = next(csv.reader([row.decode()]))
        times[t].append((int(r[6]), r[5], r[1], r[2], r[7], r[8]))
shapes = collections.defaultdict(list)
wanted = {v[1] for v in trip.values()}
for r in rows("shapes"):
    if r["shape_id"] in wanted:
        shapes[r["shape_id"]].append(
            (
                int(r["shape_pt_sequence"]),
                float(r["shape_pt_lon"]),
                float(r["shape_pt_lat"]),
            )
        )
for k in shapes:
    shapes[k] = [s[1:] for s in sorted(shapes[k])]
print("missing", len(trip) - len(times), wanted - set(shapes))
json.dump(
    [
        trip,
        {s: stops[s] for seq in times.values() for _, s, *_ in seq},
        {t: sorted(a) for t, a in times.items()},
        shapes,
    ],
    open(sys.argv[2], "w"),
    ensure_ascii=False,
)
