import { Alert } from 'react-native';
import { useSyncExternalStore } from 'react';
import { askAssistant, buildMessages } from './assistant';
import { addEntry, listEntries, type Entry, type Plant } from './db';
import type { AssistantOption } from './models';

/**
 * Las respuestas se generan aquí y no en la pantalla: así continúan aunque el
 * usuario salga de la conversación, y al volver se ve por dónde van.
 */
export type ChatJob = { phase: 'loading' | 'thinking' | 'streaming'; stream: string };

const jobs = new Map<number, ChatJob>();
const cancels = new Map<number, (discard: boolean) => void>();
const starting = new Set<number>();
const listeners = new Set<() => void>();

function setJob(plantId: number, job: ChatJob | null) {
  if (job) jobs.set(plantId, job);
  else jobs.delete(plantId);
  listeners.forEach((l) => l());
}

export function useChatJob(plantId: number): ChatJob | undefined {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => jobs.get(plantId),
  );
}

/** Detiene la respuesta. Con `discard` no se guarda ni lo que ya estuviera escrito. */
export function cancelReply(plantId: number, discard = false) {
  cancels.get(plantId)?.(discard);
}

function generate(plant: Plant, assistant: AssistantOption, history: Entry[], text: string, photoUri: string | null) {
  let stopped = false;
  let discarded = false;
  const messages = buildMessages(plant, history, text, photoUri, assistant.id !== 'smolvlm2-500m');
  setJob(plant.id, { phase: 'loading', stream: '' });

  const request = askAssistant(
    assistant,
    messages,
    (stream) => setJob(plant.id, { phase: 'streaming', stream }),
    () => setJob(plant.id, { phase: 'thinking', stream: '' }),
  );
  cancels.set(plant.id, (discard) => {
    stopped = true;
    discarded = discard;
    request.cancel();
  });

  void (async () => {
    try {
      const reply = await request.promise;
      if (discarded || (stopped && !reply)) return;
      await addEntry({
        plant_id: plant.id,
        role: 'assistant',
        text: reply || 'No he podido generar una respuesta. Prueba de nuevo con otra foto.',
        image_uri: null,
      });
    } catch (e: any) {
      if (!discarded) Alert.alert('El asistente falló', String(e?.message ?? e));
    } finally {
      cancels.delete(plant.id);
      setJob(plant.id, null);
    }
  })();
}

/** Guarda el mensaje del usuario y pone en marcha la respuesta. Devuelve false si ya había una en curso. */
export async function sendMessage(plant: Plant, assistant: AssistantOption, text: string, photoUri: string | null) {
  if (starting.has(plant.id) || jobs.has(plant.id)) return false;
  starting.add(plant.id);
  try {
    const history = await listEntries(plant.id);
    await addEntry({ plant_id: plant.id, role: 'user', text, image_uri: photoUri });
    generate(plant, assistant, history, text, photoUri);
    return true;
  } finally {
    starting.delete(plant.id);
  }
}

/** Vuelve a pedir respuesta al último mensaje, si se quedó sin ella (p. ej. al cerrar la app). */
export async function retryLast(plant: Plant, assistant: AssistantOption) {
  if (starting.has(plant.id) || jobs.has(plant.id)) return;
  starting.add(plant.id);
  try {
    const history = await listEntries(plant.id);
    const last = history.pop();
    if (last?.role === 'user') generate(plant, assistant, history, last.text, last.image_uri);
  } finally {
    starting.delete(plant.id);
  }
}
