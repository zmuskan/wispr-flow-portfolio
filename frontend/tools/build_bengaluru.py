"""Builds src/data/bengaluru.json from a checkout of zmuskan/NIVAAS-V1.

Each entry is one of NIVAAS's verified OpenStreetMap reference points, joined to
the June 2021 listing file by name: [name, x, z, listings, median asking rent].
    python tools/build_bengaluru.py ../../NIVAAS-V1
"""
import collections, csv, json, math, re, statistics, sys
from pathlib import Path

root = Path(sys.argv[1])
key = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
rents = collections.defaultdict(list)
with open(root / "data/raw/rentals/Bangalore_rent.csv", encoding="utf-8-sig") as f:
    for row in csv.DictReader(f):
        try:
            price = float(row["price"].replace(",", ""))
            # The file writes some high rents in lakhs. NIVAAS converts them the same way.
            rents[key(row["locality"])].append(price * 100_000 if price < 100 else price)
        except ValueError:
            pass
anchors = json.loads((root / "backend/app/data/locality_anchors.json").read_text())["anchors"]
names = {"Hsr Layout": "HSR Layout", "Btm Layout": "BTM Layout", "Jp Nagar": "JP Nagar"}
out, seen = [], set()
for a in anchors:
    k = key(a["name"])
    if k in seen or not rents[k]:
        continue
    seen.add(k)
    x = (a["lon"] - 77.625) * 111.32 * math.cos(math.radians(12.97))
    z = -(a["lat"] - 12.965) * 110.57
    out.append([names.get(a["name"], a["name"]), round(x, 3), round(z, 3), len(rents[k]), round(statistics.median(rents[k]))])
out.sort(key=lambda r: -r[3])
Path(__file__).parent.joinpath("../src/data/bengaluru.json").write_text(json.dumps(out, ensure_ascii=False).replace("], [", "],\n["))
print(len(out), "localities")
