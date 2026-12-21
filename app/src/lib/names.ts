import commonNames from '../data/commonNames.json';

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
