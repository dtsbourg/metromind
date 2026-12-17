"""Build local population centroids. Requires pyproj. Source INSEE Filosofi 2021,
including imputed values, https://www.insee.fr/fr/statistiques/8735162?sommaire=8735243
Run from project root with the path to Filosofi2021_carreaux_200m_csv.zip.
"""
from math import radians, cos, tan, asinh
from zipfile import ZipFile
from pyproj import Transformer
import json, sys, csv, io

convert = Transformer.from_crs(3035, 4326, always_xy=True)
scale = 6371000 * cos(radians(48.86))
origin = asinh(tan(radians(48.86)))
cells = []
with ZipFile(sys.argv[1]).open('carreaux_200m_met.csv') as source:
    reader = csv.reader(io.TextIOWrapper(source,encoding='utf8'))
    header = next(reader)
    assert header[0] == 'idcar_200m' and header[6] == 'ind'
    for fields in reader:
        n, e = fields[0].split('mN')[1].split('E')
        lng, lat = convert.transform(int(e) + 100, int(n) + 100)
        if 1.43 <= lng <= 3.57 and 48.10 <= lat <= 49.27:
            x = round(scale * radians(lng - 2.35))
            y = round(scale * (origin - asinh(tan(radians(lat)))))
            cells.append([x, y, round(10 * float(fields[6]))])
with open('server/population.json', 'w') as out:
    json.dump(cells, out, separators=(',', ':'))
print(len(cells), sum(r[2] for r in cells)/10)
