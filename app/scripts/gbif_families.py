"""Writes src/data/families.json: genus -> botanical family, from GBIF.

Usage (from app/): python scripts/gbif_families.py src/data

Only genus names are sent to GBIF (a public service that needs no key).
"""
import json
import sys
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

out = Path(sys.argv[1])
labels = json.load(open(out / 'plantLabels.json', encoding='utf-8'))
genera = sorted({x.split()[0] for x in labels})


# Genera that GBIF does not resolve without ambiguity.
MANUAL = {
    'Aronia': 'Rosaceae', 'Callisia': 'Commelinaceae', 'Cedrus': 'Pinaceae', 'Cynodon': 'Poaceae',
    'Cyrtanthus': 'Amaryllidaceae', 'Fittonia': 'Acanthaceae', 'Goeppertia': 'Marantaceae',
    'Helleborus': 'Ranunculaceae', 'Hepatica': 'Ranunculaceae', 'Hosta': 'Asparagaceae',
    'Kniphofia': 'Asphodelaceae', 'Lasia': 'Araceae', 'Lemna': 'Araceae', 'Nematanthus': 'Gesneriaceae',
    'Potamogeton': 'Potamogetonaceae', 'Schlumbergera': 'Cactaceae', 'Streptocarpus': 'Gesneriaceae',
    'Washingtonia': 'Arecaceae',
}


def family(genus):
    q = urllib.parse.urlencode({'name': genus, 'rank': 'GENUS', 'kingdom': 'Plantae'})
    req = urllib.request.Request(f'https://api.gbif.org/v1/species/match?{q}', headers={'User-Agent': 'plant-data/0.1'})
    for _ in range(3):
        try:
            d = json.loads(urllib.request.urlopen(req, timeout=30).read())
            return genus, d.get('family') if d.get('matchType') != 'NONE' else None
        except Exception:
            pass
    return genus, None


with ThreadPoolExecutor(8) as ex:
    found = dict(ex.map(family, genera))
found.update({g: f for g, f in MANUAL.items() if g in found and not found[g]})
missing = [g for g, f in found.items() if not f]
data = {g: f for g, f in sorted(found.items()) if f}
with open(out / 'families.json', 'w', encoding='utf-8', newline='\n') as fh:
    json.dump(data, fh, ensure_ascii=False, indent=0, separators=(',', ': '))
    fh.write('\n')
print(f'{len(data)} of {len(genera)} genera with a family; missing: {missing}')
