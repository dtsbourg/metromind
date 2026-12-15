"""Map quarterly IDFM validation data to V0 parent stations and timed OD requests."""

import csv
import gzip
import hashlib
import io
import json
import sys
import zipfile
from collections import Counter, defaultdict
from pathlib import Path
from statistics import median

import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra

root = Path(__file__).resolve().parents[1]
src = Path(sys.argv[1])
out = root / "sim"
(out / "scenarios").mkdir(parents=True, exist_ok=True)
train = ["04-07", "04-14", "05-05", "05-12", "05-19", "05-26", "06-02", "06-09"]
test = ["06-16", "06-23", "06-30"]


def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def save(p, data):
    raw = json.dumps(data, separators=(",", ":"), ensure_ascii=False).encode()
    p.write_bytes(gzip.compress(raw, compresslevel=5, mtime=0))


def rows(file):
    with open(src / file, encoding="utf-8-sig") as f:
        yield from csv.reader(f, delimiter=";")


def match(row):
    co, net, code, zdc, name = row
    z = zdc.split(".")[0]
    if net == "764" or name == "FUNICULAIRE":
        return None
    if net == "801" and z == "71264":
        z = "474151"
    if net == "110" and z == "62172":
        z = "71860"
    if net == "760" and name == "Aéroport d'Orly" and not z:
        z = "63284"
    if z not in keys:
        return None
    return keys[z], co, net, code


rail = root / "public/rail.bin"
with gzip.open(rail) as f:
    db = json.load(f)
with (src / "raw.json").open() as f:
    trip, stops, seqs, _ = json.load(f)
keys = {}
for name, x, y, group in stops.values():
    keys.setdefault(group.split(":")[-1], len(keys))
stations = db["stations"]
n = len(stations)
assert n == len(keys) == 770
idx = {k: keys[v[3].split(":")[-1]] for k, v in stops.items()}
daily = np.zeros((len(train) + len(test), n), dtype=np.int64)
entries = Counter()
excluded = Counter()
available = Counter()
for date, co, net, code, z, name, cat, num in rows("entries.csv"):
    if date[:5] != "2026-" or date[5:] not in train + test:
        continue
    day = (train + test).index(date[5:])
    value = int(float(num or 0))
    key = match((co, net, code, z, name))
    if day < len(train):
        available["total"] += value
    if key is None:
        if day < len(train):
            excluded[
                "tram/funicular"
                if net == "764" or name == "FUNICULAIRE"
                else "unmatched"
            ] += value
        continue
    daily[day, key[0]] += value
    if day < len(train):
        entries[key] += value
profiles = defaultdict(lambda: np.zeros(24))
for co, net, code, z, name, cat, h, share in rows("profiles.csv"):
    if cat != "JOHV" or h == "ND":
        continue
    k = match((co, net, code, z, name))
    if k is not None:
        profiles[k][(int(h.split("H")[0]) - 4) % 24] += float(share)
fallback = sum(profiles.values())
fallback /= fallback.sum()
weights = np.zeros((n, 24))
missing = 0
for k, v in entries.items():
    p = profiles[k]
    if not p.sum():
        missing += v
        p = fallback
    weights[k[0]] += v * p / p.sum() / len(train)
targets = np.rint(daily[: len(train)].mean(axis=0)).astype(int)
hourly = np.floor(weights).astype(int)
for i, count in enumerate(targets - hourly.sum(axis=1)):
    hourly[i, np.argsort(hourly[i] - weights[i], kind="stable")[:count]] += 1
assert np.all(hourly.sum(axis=1) == targets)
report = {
    "sourceHashes": {
        k: digest(src / k) for k in ("entries.csv", "profiles.csv", "idfm.zip")
    },
    "railSHA256": digest(rail),
    "fitTuesdays2026": train,
    "holdoutTuesdays2026": test,
    "trainingValidations": available["total"],
    "excluded": dict(excluded),
    "matchedPercent": round(100 * sum(entries.values()) / available["total"], 3),
    "fallbackProfileEntriesOverTraining": missing,
    "originGroups": int(np.count_nonzero(targets)),
    "stationGroups": n,
    "targetEntries": int(targets.sum()),
    "holdout": [],
}
for date, observed in zip(test, daily[len(train) :]):
    report["holdout"].append(
        {
            "date": "2026-" + date,
            "observed": int(observed.sum()),
            "stationWAPE": round(
                100 * np.abs(observed - targets).sum() / observed.sum(), 3
            ),
            "networkBiasPct": round(100 * (targets.sum() / observed.sum() - 1), 3),
        }
    )
report["pooledStationWAPE"] = round(
    100
    * float(np.abs(daily[len(train) :] - targets).sum() / daily[len(train) :].sum()),
    3,
)
print(report, flush=True)
with (out / "station-hours.csv").open("w") as f:
    w = csv.writer(f)
    w.writerow(
        [
            "index",
            "id_zdc",
            "station",
            "entries",
            *[f"{i % 24:02}h" for i in range(4, 28)],
            *test,
        ]
    )
    for z, i in keys.items():
        w.writerow(
            [i, z, stations[i][0], targets[i], *hourly[i], *daily[len(train) :, i]]
        )
walk = defaultdict(list)
with zipfile.ZipFile(src / "idfm.zip") as z:
    for r in csv.DictReader(io.TextIOWrapper(z.open("transfers.txt"))):
        a, b = r["from_stop_id"], r["to_stop_id"]
        if (
            a in idx
            and b in idx
            and r["transfer_type"] == "2"
            and r["min_transfer_time"]
        ):
            walk[idx[a], idx[b]].append(int(r["min_transfer_time"]))
# Each station has a ready vertex and an arrived vertex. Only directed ride
# edges go ready -> arrived. Every extra leg incurs an explicit walk.
edges = {}
links = {}
for i in range(n):
    edges[n + i, i] = 240
for (i, j), values in walk.items():
    edges[n + i, j] = max(60, int(median(values)))


def sec(s):
    h, m, t = map(int, s.split(":"))
    return h * 3600 + m * 60 + t


ordered = sorted(seqs, key=lambda k: sec(seqs[k][0][3]))
noDrop = {}
pairs = defaultdict(list)
for rid, (pid, t, blocked) in enumerate(db["runs"]):
    key = ordered[rid]
    s = seqs[key]
    path, ids, _ = db["patterns"][pid]
    line = db["paths"][path][0]
    assert (
        trip[key][0] == line and ids == [idx[v[1]] for v in s] and t[1] == sec(s[0][3])
    )
    skip = [i for i, v in enumerate(s) if i > 0 and v[5] == "1"]
    if skip:
        noDrop[rid] = skip
    for a, i in enumerate(ids):
        if a in blocked:
            continue
        for b in range(a + 1, len(ids)):
            if b in skip or i == ids[b]:
                continue
            pairs[i, ids[b], line].append(t[4 * b] - t[4 * a + 1])
# An expected wait approximation discourages rare express patterns.
for (i, j, line), times in pairs.items():
    cost = int(median(times)) + min(1800, max(60, 36000 // len(times)))
    if cost < edges.get((i, n + j), 1e9):
        edges[i, n + j] = cost
        links[i, j] = line
del pairs
I, J = zip(*edges)
graph = csr_matrix((list(edges.values()), (I, J)), shape=(2 * n, 2 * n))
dist, pred = dijkstra(graph, indices=np.arange(n), return_predecessors=True)
minutes = dist[:, n:] / 60
np.fill_diagonal(minutes, np.inf)
print(
    "reachable pairs",
    np.isfinite(minutes).sum(),
    "transfer edges",
    len(walk),
    flush=True,
)
report.update(gtfsTransferEdges=len(walk), betweenGroups=sum(i != j for i, j in walk))
# Attribution to destinations is modeled. Morning alightings favor stations
# where many riders start in the afternoon and conversely after work.
attractions = [hourly[:, 12:16].sum(axis=1), targets, hourly[:, 2:6].sum(axis=1)]
cdfs = []
for attr in attractions:
    w = (attr[None, :] ** 0.8) * np.exp(-minutes / 26)
    cdf = np.cumsum(w, axis=1)
    cdfs.append(cdf / np.where(cdf[:, [-1]] > 0, cdf[:, [-1]], 1))
items = {}
routes = []
legs = []
legids = {}


def route(i, j):
    if (i, j) in items:
        return items[i, j]
    r = []
    v = j
    while True:
        u = int(pred[i, n + v])
        line = links[u, v]
        if (u, v, line) not in legids:
            legids[u, v, line] = len(legs)
            legs.append([line, u, v])
        r.append(legids[u, v, line])
        if u == i:
            break
        v = int(pred[i, u]) - n
        r.append(edges[n + v, u])
    assert len(r) < 100
    items[i, j] = len(routes)
    routes.append(r[::-1])
    return len(routes) - 1


for seed in [11, 29, 47]:
    rng = np.random.default_rng(seed)
    packets = []
    for hour in range(24):
        cdf = cdfs[0 if hour <= 5 else 2 if 12 <= hour <= 17 else 1]
        for i, v in enumerate(hourly[:, hour]):
            if not v:
                continue
            groups = int((v + 23) // 24)
            dest = np.searchsorted(cdf[i], (rng.random() + np.arange(groups)) / groups)
            rng.shuffle(dest)
            times = (
                (hour + 4) * 3600
                + ((np.arange(groups) + rng.random(groups)) * 3600 / groups)
            ).astype(int)
            for k, (j, t) in enumerate(zip(dest, times)):
                count = int(v * (k + 1) // groups - v * k // groups)
                packets.append([int(t), count, route(i, int(j)) if j < n else -1])
    packets.sort()
    assert sum(p[1] for p in packets) == int(targets.sum())
    print(seed, len(packets), len(routes), len(legs), flush=True)
    save(out / f"scenarios/{seed}.bin", packets)
save(out / "routes.bin", {"legs": legs, "routes": routes, "noDrop": noDrop})
(out / "calibration.json").write_text(json.dumps(report, indent=2) + "\n")
