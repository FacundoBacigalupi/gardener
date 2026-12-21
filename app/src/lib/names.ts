import commonNames from '../data/commonNames.json';
import plantLabels from '../data/plantLabels.json';

const dict = commonNames as Record<string, string>;

/** Nombre común en español (si lo conocemos) para un nombre científico. */
export function commonName(scientific: string): string | null {
  return dict[scientific.trim()] ?? null;
}

/** "Costilla de Adán (Monstera deliciosa)" o solo el científico si no hay nombre común. */
export function displaySpecies(scientific: string): string {
  const c = commonName(scientific);
  return c ? `${c.split(',')[0]} (${scientific})` : scientific;
}

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// El modelo repite alguna especie (sinónimos): aquí solo una vez.
const index = [...new Set(plantLabels as string[])]
  .map((species) => ({ species, text: plain(`${species} ${dict[species] ?? ''}`) }));

const known = new Set(index.map((e) => e.species));

/** Si el nombre científico está en el catálogo (los modelos a veces se los inventan). */
export function isKnownSpecies(scientific: string) {
  return known.has(scientific.trim());
}

/** Busca entre las especies conocidas por nombre científico o común, sin acentos. */
export function searchSpecies(query: string, limit = 6): string[] {
  const q = plain(query.trim());
  if (q.length < 3) return [];
  return index.filter((e) => e.text.includes(q)).slice(0, limit).map((e) => e.species);
}
