"""Build the station catchment lookup from geo.api.gouv.fr boundary extracts."""
import json
import math
from pathlib import Path
from sys import argv
from shapely.geometry import Point, shape
from shapely.ops import transform

scale = 6371000 * math.cos(math.radians(48.86))
def mercator(lat):
    return math.asinh(math.tan(math.radians(lat)))

def project(lon, lat):
    return scale * math.radians(lon - 2.35), scale * (mercator(48.86) - mercator(lat))

stations = json.loads(Path("sim/stations.json").read_text())
points = [Point(x,y) for _,x,y,_ in stations]
areas = []
for src in argv[1:]:
    for feature in json.loads(Path(src).read_text())["features"]:
        props = feature["properties"]
        code = props["code"]
        if code == "75056":
            continue
        poly = transform(project, shape(feature["geometry"]))
        ids = [i for i,p in enumerate(points) if poly.covers(p)]
        if not ids:
            continue
        simple = poly.simplify(28)
        rings = []
        for part in getattr(simple,"geoms",[simple]):
            for ring in [part.exterior, *part.interiors]:
                rings.append([round(c) for xy in ring.coords for c in xy])
        center = poly.representative_point()
        areas.append(dict(code=code, name=props["nom"].replace(" Arrondissement",""), ids=ids,
                          center=[round(center.x),round(center.y)], rings=rings))
assert sum(a["code"].startswith("75") for a in areas)==20
print(len(areas),"areas,",sum(len(a["ids"]) for a in areas),"stations")
Path("public/communes.json").write_text(json.dumps(areas,ensure_ascii=False,separators=(",",":"))+"\n")
