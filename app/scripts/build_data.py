"""Builds plantLabels.json from Iris model.json/labels.txt and fills in names from Wikidata.

Usage: python scripts/build_data.py <model_folder> src/data
"""
import json, sys, time, urllib.request, urllib.parse
model_dir, data = sys.argv[1], sys.argv[2]
meta = json.load(open(model_dir + '/model.json', encoding='utf-8'))
ids = [l.strip() for l in open(model_dir + '/labels.txt', encoding='utf-8') if l.strip()]
species = [meta['species'][i] for i in ids]
assert len(species) == 1569
json.dump(species, open(data + '/plantLabels.json', 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=0)

names = json.load(open(data + '/commonNames.json', encoding='utf-8'))
missing = sorted({s for s in species if s not in names})
print('species', len(set(species)), 'without name', len(missing))

def query(batch):
    values = ' '.join(json.dumps(s, ensure_ascii=False) for s in batch)
    q = '''SELECT ?n ?common ?label WHERE { VALUES ?n { %s } ?i wdt:P225 ?n .
      OPTIONAL { ?i wdt:P1843 ?common FILTER(lang(?common)="es") }
      OPTIONAL { ?i rdfs:label ?label FILTER(lang(?label)="es") } }''' % values
    req = urllib.request.Request('https://query.wikidata.org/sparql', data=urllib.parse.urlencode({'query': q, 'format': 'json'}).encode(),
                                 headers={'User-Agent': 'plant-names-script/1.0'})
    return json.load(urllib.request.urlopen(req, timeout=90))['results']['bindings']

found = {}
for i in range(0, len(missing), 100):
    for r in query(missing[i:i + 100]):
        n = r['n']['value']
        for key, rank in (('common', 0), ('label', 1)):
            v = r.get(key, {}).get('value', '').strip()
            # The label is usually the scientific name itself: useless.
            if v and v.lower() != n.lower() and v.split()[0] != n.split()[0]:
                if n not in found or rank < found[n][0]:
                    found[n] = (rank, v)
    time.sleep(1)
for n, (_, v) in found.items():
    names[n] = v[0].upper() + v[1:]
json.dump(names, open(data + '/commonNames.json', 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=0)
print('new names', len(found), 'coverage', sum(s in names for s in set(species)), '/', len(set(species)))
