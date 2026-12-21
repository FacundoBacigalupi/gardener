import * as Device from 'expo-device';
import { ASSISTANTS, type AssistantOption } from './models';

/** RAM total del dispositivo en GB, o null si no se puede saber. */
export function deviceRamGB(): number | null {
  const bytes = Device.totalMemory;
  return bytes ? bytes / 1024 ** 3 : null;
}

// RAM mínima (GB útiles que reporta el sistema) para mover cada asistente con holgura.
// Los móviles de "6 GB" y "8 GB" suelen reportar ~5,5 y ~7,4.
const MIN_RAM_GB: Record<string, number> = { 'qwen3vl-2b': 5.3, 'gemma3-4b': 7 };

/** El asistente recomendado para el dispositivo. */
export function recommendedAssistant(): AssistantOption {
  const ram = deviceRamGB();
  const id = ram !== null && ram >= MIN_RAM_GB['qwen3vl-2b'] ? 'qwen3vl-2b' : 'smolvlm2-500m';
  return ASSISTANTS.find((a) => a.id === id)!;
}

export function ramLabel(): string {
  const ram = deviceRamGB();
  return ram === null ? 'RAM desconocida' : `${ram.toFixed(1).replace('.', ',')} GB de RAM`;
}

/** true si elegir este asistente probablemente sea demasiado para el móvil. */
export function isTooHeavy(a: AssistantOption): boolean {
  const ram = deviceRamGB();
  return ram !== null && ram < (MIN_RAM_GB[a.id] ?? 0);
}
