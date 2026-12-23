import { File } from 'expo-file-system';
import { classifyPlant, type Prediction } from './classifier';
import { getIdentifier, type Backend } from './settings';

export type Identification = {
  predictions: Prediction[];
  /** Who answered. */
  source: Backend;
  /** True when the scores are those of Iris 9, which lib/confidence.ts was measured with. */
  calibrated: boolean;
  /** Something to tell the user, e.g. that a remote identifier failed and the phone answered. */
  notice?: string;
};

/** A failure with a message that can be shown as it is. */
class RemoteError extends Error {}

const TIMEOUT_MS = 60000; // a full-size photo upload on mobile data can be slow
const IRIS = 'iris9';

async function request(url: string, init: RequestInit, what: string): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (e) {
    // Keep the real cause: a timeout and a refused connection need different fixes.
    const timedOut = controller.signal.aborted;
    const detail = timedOut ? `no respondió en ${TIMEOUT_MS / 1000} s` : e instanceof Error ? e.message : String(e);
    throw new RemoteError(`No se pudo conectar con ${what} (${detail}).`);
  } finally {
    clearTimeout(timer);
  }
}

async function viaPlantNet(uri: string, key: string, topK: number): Promise<Identification> {
  if (!key.trim()) throw new RemoteError('Falta la clave de Pl@ntNet.');
  const form = new FormData();
  // Expo's fetch rejects React Native's { uri, name, type } parts: it needs a Blob, and a File is one.
  form.append('images', new File(uri));
  const url = `https://my-api.plantnet.org/v2/identify/all?api-key=${encodeURIComponent(key.trim())}&nb-results=${topK}&lang=es`;
  const r = await request(url, { method: 'POST', body: form }, 'Pl@ntNet');
  if (r.status === 404) throw new RemoteError('Pl@ntNet no reconoce ninguna planta en la foto.');
  if (r.status === 429) throw new RemoteError('Se acabaron las identificaciones gratuitas de hoy en Pl@ntNet (500 al día).');
  if (r.status === 401 || r.status === 403) throw new RemoteError('Pl@ntNet no acepta la clave.');
  if (!r.ok) throw new RemoteError(`Pl@ntNet respondió con el error ${r.status}.`);
  const json = (await r.json()) as { results?: { score: number; species: { scientificNameWithoutAuthor: string; commonNames?: string[] } }[] };
  const predictions = (json.results ?? []).slice(0, topK).map((x) => ({ label: x.species.scientificNameWithoutAuthor, score: x.score, commonNames: x.species.commonNames }));
  if (!predictions.length) throw new RemoteError('Pl@ntNet no devolvió ninguna especie.');
  return { predictions, source: 'plantnet', calibrated: false };
}

/** Normalizes what the user typed: adds http:// and drops the trailing slash. */
export function serverBase(url: string): string {
  const t = url.trim().replace(/\/+$/, '');
  return /^https?:\/\//i.test(t) ? t : `http://${t}`;
}

async function viaServer(uri: string, url: string, token: string, topK: number): Promise<Identification> {
  if (!url.trim()) throw new RemoteError('Falta la dirección del servidor.');
  const image = await new File(uri).base64();
  const r = await request(
    `${serverBase(url)}/identify`,
    { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token.trim()}` }, body: JSON.stringify({ image, top: topK }) },
    'el servidor del PC',
  );
  if (r.status === 401) throw new RemoteError('El servidor del PC no acepta el código.');
  if (!r.ok) throw new RemoteError(`El servidor del PC respondió con el error ${r.status}.`);
  const json = (await r.json()) as { model?: string; predictions?: Prediction[] };
  if (!json.predictions?.length) throw new RemoteError('El servidor del PC no devolvió ninguna especie.');
  return { predictions: json.predictions.slice(0, topK), source: 'server', calibrated: json.model === IRIS };
}

/** Asks the PC server who it is: used by the "Test connection" button. Returns its model name. */
export async function testServer(url: string, token: string): Promise<string> {
  if (!url.trim()) throw new RemoteError('Escribe la dirección del servidor.');
  const r = await request(`${serverBase(url)}/health`, { headers: { Authorization: `Bearer ${token.trim()}` } }, 'el servidor del PC');
  if (r.status === 401) throw new RemoteError('Conecta, pero el código no coincide.');
  if (!r.ok) throw new RemoteError(`El servidor del PC respondió con el error ${r.status}.`);
  const json = (await r.json()) as { model?: string };
  return json.model ?? 'desconocido';
}

/**
 * Identifies the plant with the chosen backend. If a remote one fails (no network, no quota, PC off),
 * the phone's own model answers and `notice` says why: it is always available.
 */
export async function identifyPlant(uri: string, topK = 5): Promise<Identification> {
  const cfg = getIdentifier();
  if (cfg.backend !== 'local') {
    try {
      return cfg.backend === 'plantnet' ? await viaPlantNet(uri, cfg.plantnetKey, topK) : await viaServer(uri, cfg.serverUrl, cfg.serverToken, topK);
    } catch (e) {
      const reason = e instanceof RemoteError ? e.message : 'Falló la identificación remota.';
      const predictions = await classifyPlant(uri, topK);
      return { predictions, source: 'local', calibrated: true, notice: `${reason} Respondió el identificador del móvil.` };
    }
  }
  return { predictions: await classifyPlant(uri, topK), source: 'local', calibrated: true };
}
