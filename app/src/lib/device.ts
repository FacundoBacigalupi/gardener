import * as Device from 'expo-device';
import { ASSISTANTS, type AssistantOption } from './models';

/** RAM total del dispositivo en GB, o null si no se puede saber. */
export function deviceRamGB(): number | null {
  const bytes = Device.totalMemory;
  return bytes ? bytes / 1024 ** 3 : null;
}

// Gemma 3 4B (Q4 + proyector visual ≈ 3,3 GB en disco) necesita holgura sobre el SO y la propia app.
const GEMMA_MIN_RAM_GB = 7;

/** El asistente más capaz que el dispositivo puede mover con comodidad. */
export function recommendedAssistant(): AssistantOption {
  const ram = deviceRamGB();
  const light = ASSISTANTS.find((a) => a.id === 'smolvlm2-500m')!;
  const quality = ASSISTANTS.find((a) => a.id === 'gemma3-4b')!;
  // Los móviles de "8 GB" suelen reportar ~7,3-7,6 GB útiles, de ahí el umbral de 7.
  return ram !== null && ram >= GEMMA_MIN_RAM_GB ? quality : light;
}

export function ramLabel(): string {
  const ram = deviceRamGB();
  return ram === null ? 'RAM desconocida' : `${ram.toFixed(1).replace('.', ',')} GB de RAM`;
}

/** true si elegir este asistente probablemente sea demasiado para el móvil. */
export function isTooHeavy(a: AssistantOption): boolean {
  const ram = deviceRamGB();
  return a.id === 'gemma3-4b' && ram !== null && ram < GEMMA_MIN_RAM_GB;
}
