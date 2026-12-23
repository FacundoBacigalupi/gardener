// How far to trust the classifier's best candidate. Measured with scripts/bench.py on
// photos of the catalog species: from 0.9 up almost every answer was right, between 0.5 and
// 0.9 about half were, and below 0.5 most were wrong or the plant was not in the catalog.
// Keep HIGH and LOW in step with scripts/bench.py.
export const HIGH = 0.9;
export const LOW = 0.5;

export type Level = 'high' | 'medium' | 'low';

export function confidenceLevel(score: number): Level {
  return score >= HIGH ? 'high' : score >= LOW ? 'medium' : 'low';
}

/**
 * True when the species of a saved plant should not be taken for granted.
 * `confidence` follows the database convention: > 0 classifier score, 0 the user's own
 * choice (trusted), < 0 an unverified name from the assistant.
 */
export function isDoubtful(confidence: number): boolean {
  return confidence !== 0 && confidence < LOW;
}
