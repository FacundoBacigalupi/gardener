import families from '../data/families.json';

const byGenus = families as Record<string, string>;

/** Genus of a scientific name, or null for something that is not a name ("Planta sin identificar"). */
export function genusOf(species: string): string | null {
  const g = species.trim().split(' ')[0];
  return g in byGenus ? g : null;
}

/** Botanical family of a species (from its genus), or null if unknown. */
export function familyOf(species: string): string | null {
  const g = genusOf(species);
  return g ? byGenus[g] : null;
}
