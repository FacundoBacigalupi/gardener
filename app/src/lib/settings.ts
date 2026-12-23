import { useSyncExternalStore } from 'react';
import * as SecureStore from 'expo-secure-store';
import { getSetting, setSetting } from './db';
import { recommendedAssistant } from './device';
import { ASSISTANTS, type AssistantOption } from './models';

let assistantId = recommendedAssistant().id;
const listeners = new Set<() => void>();

// How plants are identified: on the phone (default), with a Pl@ntNet key, or with a program
// running on the user's PC.
export type Backend = 'local' | 'plantnet' | 'server';
export type IdentifierConfig = { backend: Backend; plantnetKey: string; serverUrl: string; serverToken: string };
export type Secret = 'plantnetKey' | 'serverToken';

// The two secrets live in the system's encrypted storage (Android Keystore), never in the
// database: that one only keeps the choice and the PC address.
const SECRET_KEYS: Record<Secret, string> = { plantnetKey: 'gardener.plantnetKey', serverToken: 'gardener.serverToken' };

let identifier: IdentifierConfig = { backend: 'local', plantnetKey: '', serverUrl: '', serverToken: '' };

function persistPlain() {
  const { backend, serverUrl } = identifier;
  void setSetting('identifier', JSON.stringify({ backend, serverUrl }));
}

export async function loadSettings() {
  const saved = await getSetting('assistant');
  if (saved && ASSISTANTS.some((a) => a.id === saved)) {
    assistantId = saved;
  }
  try {
    const raw = await getSetting('identifier');
    if (raw) {
      const stored = JSON.parse(raw) as Partial<IdentifierConfig>;
      identifier = { ...identifier, backend: stored.backend ?? 'local', serverUrl: stored.serverUrl ?? '' };
      // Earlier versions kept the secrets in the database: move them and rewrite it without them.
      const legacy = (['plantnetKey', 'serverToken'] as Secret[]).filter((k) => stored[k]);
      for (const k of legacy) await SecureStore.setItemAsync(SECRET_KEYS[k], stored[k] as string);
      if (legacy.length) persistPlain();
    }
  } catch {
    // Corrupt value: keep the defaults.
  }
  for (const k of Object.keys(SECRET_KEYS) as Secret[]) {
    try {
      identifier[k] = (await SecureStore.getItemAsync(SECRET_KEYS[k])) ?? '';
    } catch {
      // Storage unavailable: the secret counts as not set.
    }
  }
  identifier = { ...identifier };
  listeners.forEach((l) => l());
}

export function getIdentifier(): IdentifierConfig {
  return identifier;
}

/** Saves the choice or the PC address (not secret). */
export function saveIdentifier(patch: Partial<Pick<IdentifierConfig, 'backend' | 'serverUrl'>>) {
  identifier = { ...identifier, ...patch };
  listeners.forEach((l) => l());
  persistPlain();
}

/** Saves a secret in the encrypted storage; an empty value deletes it. Throws if the storage fails. */
export async function saveSecret(name: Secret, value: string) {
  const v = value.trim();
  if (v) await SecureStore.setItemAsync(SECRET_KEYS[name], v);
  else await SecureStore.deleteItemAsync(SECRET_KEYS[name]);
  identifier = { ...identifier, [name]: v };
  listeners.forEach((l) => l());
}

export function useIdentifier(): IdentifierConfig {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => identifier,
  );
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
