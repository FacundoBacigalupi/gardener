import { Platform } from 'react-native';
import { initLlama, type LlamaContext } from 'llama.rn';
import type { Entry, Plant } from './db';
import { commonName } from './names';
import { nativePath, type AssistantOption } from './models';

let ctx: LlamaContext | null = null;
let loadedId: string | null = null;
let loading: Promise<LlamaContext> | null = null;
let loadingId: string | null = null;

/** Carga (o reutiliza) el modelo de visión+lenguaje. Puede tardar unos segundos la primera vez. */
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
      ctx_shift: false, // obligatorio con multimodal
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

export function stopAssistant() {
  return ctx?.stopCompletion();
}

export function systemPrompt(plant: Plant) {
  const pct = Math.round(plant.confidence * 100);
  const common = commonName(plant.species);
  return [
    'Eres Gardener, un asistente de jardinería amable y práctico. Responde SIEMPRE en español, con frases cortas y claras.',
    `Planta del usuario: "${plant.nickname}". Especie: ${plant.species}${common ? ` (nombre común: ${common})` : ''}` +
      (plant.confidence > 0 ? `, identificada por un clasificador con ${pct}% de confianza.` : ', indicada por el usuario.') +
      (plant.location ? ` Ubicación: ${plant.location}.` : ''),
    'Cuando recibas una foto: 1) describe lo que ves (hojas, color, manchas, plagas, humedad del sustrato); 2) indica el estado general (Sano / Atención / Grave) y las 2-3 causas más probables; 3) da pasos concretos para hoy y para esta semana; 4) di qué foto o dato necesitas después.',
    'No inventes datos. Si la foto no es clara o dudas, dilo y pide otra. Si la planta puede ser tóxica para mascotas o personas, avísalo.',
  ].join('\n');
}

type ChatMsg = {
  role: 'system' | 'user' | 'assistant';
  content: string | ({ type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } })[];
};

const MAX_HISTORY = 10;

export function buildMessages(plant: Plant, history: Entry[], userText: string, imageUri: string | null): ChatMsg[] {
  const past: ChatMsg[] = history.slice(-MAX_HISTORY).map((e) => ({
    role: e.role,
    content: (e.image_uri ? '[Foto enviada] ' : '') + e.text.slice(0, 700),
  }));
  const text = userText.trim() || 'Analiza el estado de mi planta con esta foto.';
  const user: ChatMsg = imageUri
    ? {
        role: 'user',
        content: [
          { type: 'text', text },
          { type: 'image_url', image_url: { url: imageUri } },
        ],
      }
    : { role: 'user', content: text };
  // Los modelos pequeños exigen alternancia estricta user/assistant: descartamos
  // asistentes iniciales huérfanos y mensajes consecutivos del mismo rol.
  const cleaned: ChatMsg[] = [];
  for (const m of past) {
    if (cleaned.length === 0 && m.role === 'assistant') continue;
    if (cleaned.length && cleaned[cleaned.length - 1].role === m.role) cleaned.pop();
    cleaned.push(m);
  }
  if (cleaned.length && cleaned[cleaned.length - 1].role === 'user') cleaned.pop();
  return [{ role: 'system', content: systemPrompt(plant) }, ...cleaned, user];
}

export async function askAssistant(
  opt: AssistantOption,
  messages: ChatMsg[],
  onToken: (partial: string) => void,
): Promise<string> {
  const c = await loadAssistant(opt);
  let acc = '';
  const res = await c.completion(
    {
      messages: messages as any,
      n_predict: 450,
      temperature: 0.4,
      top_p: 0.9,
      penalty_repeat: 1.1,
      stop: ['<end_of_utterance>', '<end_of_turn>', '</s>', '<|im_end|>'],
    },
    (data) => {
      acc += data.token;
      onToken(acc);
    },
  );
  return (res.text || acc).trim();
}
