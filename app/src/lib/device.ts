import * as Device from 'expo-device';
import { ASSISTANTS, type AssistantOption } from './models';

/** Total device RAM in GB, or null if unknown. */
export function deviceRamGB(): number | null {
  const bytes = Device.totalMemory;
  return bytes ? bytes / 1024 ** 3 : null;
}

// Minimum RAM (usable GB reported by the system) to run each assistant comfortably.
// "6 GB" and "8 GB" phones usually report ~5.5 and ~7.4.
const MIN_RAM_GB: Record<string, number> = { 'qwen3vl-2b': 5.3, 'gemma3-4b': 7 };

/** The recommended assistant for the device. */
export function recommendedAssistant(): AssistantOption {
  const ram = deviceRamGB();
  const id = ram !== null && ram >= MIN_RAM_GB['qwen3vl-2b'] ? 'qwen3vl-2b' : 'smolvlm2-500m';
  return ASSISTANTS.find((a) => a.id === id)!;
}

export function ramLabel(): string {
  const ram = deviceRamGB();
  return ram === null ? 'RAM desconocida' : `${ram.toFixed(1).replace('.', ',')} GB de RAM`;
}

/** true if choosing this assistant is probably too much for the phone. */
export function isTooHeavy(a: AssistantOption): boolean {
  const ram = deviceRamGB();
  return ram !== null && ram < (MIN_RAM_GB[a.id] ?? 0);
}
