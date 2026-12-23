import { Platform } from 'react-native';
import { initLlama, type LlamaContext } from 'llama.rn';
import { careSheet } from './care';
import { isDoubtful } from './confidence';
import type { Entry, Plant } from './db';
import { commonName } from './names';
import { nativePath, type AssistantOption } from './models';

let ctx: LlamaContext | null = null;
let loadedId: string | null = null;
let loading: Promise<LlamaContext> | null = null;
let loadingId: string | null = null;

/**
 * Detects that the model is looping (the same long sentence for the third time)
 * and returns the text trimmed before the first repetition; otherwise null.
 */
export function cutLoop(text: string): string | null {
  const seen = new Map<string, number[]>();
  const re = /[^.!?\n]+[.!?\n]/g;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const key = m[0].replace(/[^\p{L}]+/gu, ' ').trim().toLowerCase();
    if (key.length < 30) continue;
    const at = seen.get(key) ?? [];
    at.push(m.index);
    seen.set(key, at);
    if (at.length === 3) return text.slice(0, at[1]).trim();
  }
  return null;
}

/** Loads (or reuses) the vision+language model. May take a few seconds the first time. */
export async function loadAssistant(opt: AssistantOption): Promise<LlamaContext> {
  if (ctx && loadedId === opt.id) return ctx;
  if (loading && loadingId === opt.id) return loading;
  loadingId = opt.id;
  loading = (async () => {
    await releaseAssistant();
    const c = await initLlama({
      model: nativePath(opt.model),
      n_ctx: 4096,
      n_gpu_layers: Platform.OS === 'ios' ? 99 : 0,
      ctx_shift: false, // required for multimodal
    });
    const ok = await c.initMultimodal({ path: nativePath(opt.mmproj), use_gpu: Platform.OS === 'ios' });
    if (!ok) {
      await c.release();
      throw new Error('No se pudo inicializar la visión del modelo (mmproj).');
    }
    ctx = c;
    loadedId = opt.id;
    return c;
  })();
  try {
    return await loading;
  } finally {
    loading = null;
    loadingId = null;
  }
}

export async function releaseAssistant() {
  const c = ctx;
  ctx = null;
  loadedId = null;
  if (c) {
    try {
      await c.releaseMultimodal();
    } catch {}
    await c.release();
  }
}

// Deliberately short prompt: small models repeat long instructions
// instead of following them.
export function systemPrompt(plant: Plant, withCare = false) {
  const common = commonName(plant.species);
  const name = common ? `${common.split(',')[0]} (${plant.species})` : plant.species;
  // With low confidence the species is not taken for granted.
  const doubtful = isDoubtful(plant.confidence);
  // With a doubtful species the sheet could belong to another plant.
  const care = withCare && !doubtful ? careSheet(plant.species) : null;
  return [
    'Eres un jardinero experto. Respondes en español, de forma breve y sin repetirte.',
    `La planta ${doubtful ? 'podría ser' : 'es'}: ${name}.` + (plant.location ? ` Está en: ${plant.location}.` : ''),
    'Ante una foto, di qué ves, cómo está la planta y qué hacer. Si no estás seguro, dilo.',
    ...(care
      ? [
          `Datos de esta planta, úsalos: luz: ${care.light}. Riego: ${care.water}. Sustrato: ${care.soil}. Temperatura: ${care.temp}.`,
          `Problemas habituales: ${care.problems.join('; ')}.`,
        ]
      : []),
  ].join(' ');
}

type ChatMsg = {
  role: 'system' | 'user' | 'assistant';
  content: string | ({ type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } })[];
};

const MAX_HISTORY = 10;

export function buildMessages(
  plant: Plant,
  history: Entry[],
  userText: string,
  imageUri: string | null,
  withCare = false,
): ChatMsg[] {
  const past: ChatMsg[] = history.slice(-MAX_HISTORY).map((e) => ({
    role: e.role,
    content: (e.image_uri ? '[Foto enviada] ' : '') + e.text.slice(0, 700),
  }));
  const text = userText.trim() || '¿Cómo está mi planta y qué debo hacer?';
  // If an earlier photo got no reply, it is sent with this message:
  // without it the model describes an image it has not seen.
  for (let i = history.length - 1; !imageUri && i >= 0 && history[i].role === 'user'; i--) {
    imageUri = history[i].image_uri;
  }
  const user: ChatMsg = imageUri
    ? {
        role: 'user',
        content: [
          { type: 'text', text },
          { type: 'image_url', image_url: { url: imageUri } },
        ],
      }
    : { role: 'user', content: text };
  // Small models require strict user/assistant alternation: drop
  // leading orphan assistant messages and consecutive messages with the same role.
  const cleaned: ChatMsg[] = [];
  for (const m of past) {
    if (cleaned.length === 0 && m.role === 'assistant') continue;
    if (cleaned.length && cleaned[cleaned.length - 1].role === m.role) cleaned.pop();
    cleaned.push(m);
  }
  if (cleaned.length && cleaned[cleaned.length - 1].role === 'user') cleaned.pop();
  return [{ role: 'system', content: systemPrompt(plant, withCare) }, ...cleaned, user];
}

// The llama.cpp context does not accept two requests at once: they are queued.
let queue: Promise<unknown> = Promise.resolve();

export type Request<T> = { promise: Promise<T | null>; cancel: () => void };

/** Queues a job. Cancelling it stops only that one, not whichever is using the model. */
function enqueue<T>(work: (cancelled: () => boolean) => Promise<T | null>): Request<T> {
  let cancelled = false;
  let running = false;
  const job = async () => {
    if (cancelled) return null;
    running = true;
    try {
      return await work(() => cancelled);
    } finally {
      running = false;
    }
  };
  const promise = queue.then(job, job);
  queue = promise.catch(() => {});
  return {
    promise,
    cancel: () => {
      cancelled = true;
      if (running) void ctx?.stopCompletion();
    },
  };
}

/**
 * Asks the vision model to name the species. Returns "Genus species"
 * (or just the genus) and the common name if given, or null if nothing useful.
 */
export function identifyWithAssistant(
  opt: AssistantOption,
  imageUri: string,
): Request<{ species: string; common: string | null }> {
  return enqueue(async (cancelled) => {
    const c = await loadAssistant(opt);
    if (cancelled()) return null;
    const res = await c.completion({
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Identifica la planta principal de la foto. Responde en una sola línea con este formato exacto: Nombre científico | nombre común en español',
            },
            { type: 'image_url', image_url: { url: imageUri } },
          ],
        },
      ],
      n_predict: 40,
      temperature: 0,
      stop: ['\n', '<end_of_turn>', '<|im_end|>'],
    });
    const [sci = '', common = ''] = res.text.replace(/[*_"]/g, '').split('|');
    const m = sci.match(/\b([A-Z][a-z]{2,})(?:\s+(?:×\s*)?([a-z-]{3,}))?/);
    if (!m) return null;
    return { species: m[2] ? `${m[1]} ${m[2]}` : m[1], common: common.trim().replace(/\.$/, '') || null };
  });
}

export function askAssistant(
  opt: AssistantOption,
  messages: ChatMsg[],
  onToken: (partial: string) => void,
  onStart: () => void,
): Request<string> {
  return enqueue(async (cancelled) => {
    await loadAssistant(opt);
    if (cancelled()) return null;
    onStart();
    return runChat(opt, messages, onToken);
  });
}

async function runChat(
  opt: AssistantOption,
  messages: ChatMsg[],
  onToken: (partial: string) => void,
): Promise<string> {
  const c = await loadAssistant(opt);
  let acc = '';
  let cut: string | null = null;
  const res = await c.completion(
    {
      messages: messages as any,
      n_predict: 350,
      temperature: 0.3,
      top_p: 0.9,
      penalty_repeat: 1.2,
      penalty_last_n: 256,
      stop: ['<end_of_utterance>', '<end_of_turn>', '</s>', '<|im_end|>'],
    },
    (data) => {
      if (cut !== null) return;
      acc += data.token;
      cut = cutLoop(acc);
      if (cut !== null) void c.stopCompletion();
      onToken(cut ?? acc);
    },
  );
  return (cut ?? res.text ?? acc).trim() || acc.trim();
}
