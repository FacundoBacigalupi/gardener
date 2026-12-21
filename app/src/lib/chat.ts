import { Alert } from 'react-native';
import { useSyncExternalStore } from 'react';
import { askAssistant, buildMessages } from './assistant';
import { addEntry, listEntries, type Entry, type Plant } from './db';
import type { AssistantOption } from './models';

/**
 * Replies are generated here and not on the screen: they continue even if the
 * user leaves the conversation, and on return their progress is visible.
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

/** Stops the reply. With `discard`, not even the text already written is saved. */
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

/** Saves the user's message and starts the reply. Returns false if one was already running. */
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

/** Asks again for a reply to the last message if it got none (e.g. the app was closed). */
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
