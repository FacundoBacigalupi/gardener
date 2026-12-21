import careSheets from '../data/careSheets.json';

export type CareSheet = { light: string; water: string; soil: string; temp: string; problems: string[] };

const sheets = careSheets as Record<string, CareSheet>;

/** Sheet for the species or, failing that, its genus. General guidance, not reviewed by a specialist. */
export function careSheet(species: string): CareSheet | null {
  const name = species.trim();
  return sheets[name] ?? sheets[name.split(' ')[0]] ?? null;
}
