"""Completa desde GBIF los nombres en español que falten.

Uso: python scripts/gbif_names.py src/data
"""
import json, sys, collections, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
data = sys.argv[1]
species = json.load(open(data + '/plantLabels.json', encoding='utf-8'))
names = json.load(open(data + '/commonNames.json', encoding='utf-8'))

def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'plant-names-script/1.0'})
    return json.load(urllib.request.urlopen(req, timeout=30))

def one(s):
    try:
        k = get('https://api.gbif.org/v1/species/match?kingdom=Plantae&name=' + urllib.parse.quote(s)).get('usageKey')
        if not k: return s, None
        r = get('https://api.gbif.org/v1/species/%d/vernacularNames?limit=300' % k)['results']
        c = collections.Counter(x['vernacularName'].strip().lower() for x in r if x.get('language') == 'spa')
        c.pop(s.lower(), None)
        return s, c.most_common(1)[0][0] if c else None
    except Exception:
        return s, None

with ThreadPoolExecutor(6) as ex:
    res = list(ex.map(one, sorted({s for s in species if s not in names})))
n = 0
for s, v in res:
    if v:
        names[s] = v[0].upper() + v[1:]; n += 1
json.dump(names, open(data + '/commonNames.json', 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=0)
print('nuevos', n, 'cobertura', sum(s in names for s in set(species)), '/', len(set(species)))
for s in ['Crassula ovata','Portulacaria afra','Graptopetalum paraguayense','Epipremnum aureum','Dracaena trifasciata','Monstera deliciosa','Spathiphyllum wallisii','Aloe vera','Ficus elastica','Chlorophytum comosum','Zamioculcas zamiifolia','Solanum lycopersicum','Ocimum basilicum','Rosa chinensis','Hydrangea macrophylla','Pachira aquatica']:
    print(' ', s, '->', names.get(s), '' if s in species else '(no está)')
