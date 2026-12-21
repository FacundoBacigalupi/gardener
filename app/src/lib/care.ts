import careSheets from '../data/careSheets.json';

export type CareSheet = { light: string; water: string; soil: string; temp: string; problems: string[] };

const sheets = careSheets as Record<string, CareSheet>;

/** Ficha de la especie o, si no hay, la de su género. Guía general, no revisada por un especialista. */
export function careSheet(species: string): CareSheet | null {
  const name = species.trim();
  return sheets[name] ?? sheets[name.split(' ')[0]] ?? null;
}
