import commonNames from '../data/commonNames.json';
import plantLabels from '../data/plantLabels.json';

const dict = commonNames as Record<string, string>;

/** Spanish common name (if known) for a scientific name. */
export function commonName(scientific: string): string | null {
  return dict[scientific.trim()] ?? null;
}

/** "Costilla de Adán (Monstera deliciosa)", or just the scientific name without a common one. */
export function displaySpecies(scientific: string): string {
  const c = commonName(scientific);
  return c ? `${c.split(',')[0]} (${scientific})` : scientific;
}

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Everyday names for a prediction: the local dictionary first, then what the identifier returned. */
export function popularNames(p: { label: string; commonNames?: string[] }): string[] {
  const own = commonName(p.label)?.split(',').map((x) => x.trim()).filter(Boolean) ?? [];
  const seen = new Set(own.map((x) => plain(x)));
  const extra = (p.commonNames ?? []).filter((x) => x.trim() && !seen.has(plain(x)));
  return [...own, ...extra];
}

const index = (plantLabels as string[])
  .map((species) => ({ species, text: plain(`${species} ${dict[species] ?? ''}`) }));

const known = new Set(index.map((e) => e.species));

/** Whether the scientific name is in the catalog (models sometimes make them up). */
export function isKnownSpecies(scientific: string) {
  return known.has(scientific.trim());
}

/** Searches known species by scientific or common name, ignoring accents. */
export function searchSpecies(query: string, limit = 6): string[] {
  const q = plain(query.trim());
  if (q.length < 3) return [];
  return index.filter((e) => e.text.includes(q)).slice(0, limit).map((e) => e.species);
}
