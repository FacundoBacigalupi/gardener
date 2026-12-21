import { useSyncExternalStore } from 'react';
import { getSetting, setSetting } from './db';
import { recommendedAssistant } from './device';
import { ASSISTANTS, type AssistantOption } from './models';

let assistantId = recommendedAssistant().id;
const listeners = new Set<() => void>();

export async function loadSettings() {
  const saved = await getSetting('assistant');
  if (saved && ASSISTANTS.some((a) => a.id === saved)) {
    assistantId = saved;
    listeners.forEach((l) => l());
  }
}

export function selectAssistant(id: string) {
  assistantId = id;
  listeners.forEach((l) => l());
  void setSetting('assistant', id);
}

export function useAssistantId(): string {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => assistantId,
  );
}

export function useAssistant(): AssistantOption {
  const id = useAssistantId();
  return ASSISTANTS.find((a) => a.id === id) ?? ASSISTANTS[0];
}
