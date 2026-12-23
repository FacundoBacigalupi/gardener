import { useSyncExternalStore } from 'react';
import * as SecureStore from 'expo-secure-store';
import { getSetting, setSetting } from './db';

const listeners = new Set<() => void>();

// How plants are identified: on the phone (default), with a Pl@ntNet key, or with a program
// running on the user's PC.
export type Backend = 'local' | 'plantnet' | 'server';
export type IdentifierConfig = { backend: Backend; plantnetKey: string; serverUrl: string; serverToken: string };
export type Secret = 'plantnetKey' | 'serverToken' | 'aiKey';

// The two secrets live in the system's encrypted storage (Android Keystore), never in the
// database: that one only keeps the choice and the PC address.
const SECRET_KEYS: Record<Secret, string> = { plantnetKey: 'gardener.plantnetKey', serverToken: 'gardener.serverToken', aiKey: 'gardener.aiKey' };

let identifier: IdentifierConfig = { backend: 'local', plantnetKey: '', serverUrl: '', serverToken: '' };

// Optional chat with the user's own AI account: Claude, or any service with the OpenAI-style API.
export type AIProvider = 'none' | 'claude' | 'openai';
export type AIConfig = { provider: AIProvider; model: string; baseUrl: string; aiKey: string };
let ai: AIConfig = { provider: 'none', model: '', baseUrl: '', aiKey: '' };

function persistPlain() {
  const { backend, serverUrl } = identifier;
  void setSetting('identifier', JSON.stringify({ backend, serverUrl }));
}

function persistAI() {
  const { provider, model, baseUrl } = ai;
  void setSetting('ai', JSON.stringify({ provider, model, baseUrl }));
}

export async function loadSettings() {
  try {
    const raw = await getSetting('identifier');
    if (raw) {
      const stored = JSON.parse(raw) as Partial<IdentifierConfig>;
      identifier = { ...identifier, backend: stored.backend ?? 'local', serverUrl: stored.serverUrl ?? '' };
      // Earlier versions kept the secrets in the database: move them and rewrite it without them.
      const legacy = (['plantnetKey', 'serverToken'] as const).filter((k) => stored[k]);
      for (const k of legacy) await SecureStore.setItemAsync(SECRET_KEYS[k], stored[k] as string);
      if (legacy.length) persistPlain();
    }
  } catch {
    // Corrupt value: keep the defaults.
  }
  try {
    const raw = await getSetting('ai');
    if (raw) {
      const stored = JSON.parse(raw) as Partial<AIConfig>;
      ai = { ...ai, provider: stored.provider ?? 'none', model: stored.model ?? '', baseUrl: stored.baseUrl ?? '' };
    }
  } catch {
    // Corrupt value: keep the defaults.
  }
  for (const k of Object.keys(SECRET_KEYS) as Secret[]) {
    try {
      const v = (await SecureStore.getItemAsync(SECRET_KEYS[k])) ?? '';
      if (k === 'aiKey') ai.aiKey = v;
      else identifier[k] = v;
    } catch {
      // Storage unavailable: the secret counts as not set.
    }
  }
  identifier = { ...identifier };
  ai = { ...ai };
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
  if (name === 'aiKey') ai = { ...ai, aiKey: v };
  else identifier = { ...identifier, [name]: v };
  listeners.forEach((l) => l());
}

export function getAI(): AIConfig {
  return ai;
}

/** Saves the AI choice, model or service address (not secret). */
export function saveAI(patch: Partial<Pick<AIConfig, 'provider' | 'model' | 'baseUrl'>>) {
  ai = { ...ai, ...patch };
  listeners.forEach((l) => l());
  persistAI();
}

export function useAI(): AIConfig {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => ai,
  );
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
