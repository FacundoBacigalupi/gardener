import { useSyncExternalStore } from 'react';
import { Directory, File, Paths } from 'expo-file-system';

export type RemoteFile = {
  key: string;
  filename: string;
  url: string;
  /** Tamaño aproximado en MB; se usa para validar la descarga y mostrar al usuario. */
  sizeMB: number;
};

export type AssistantOption = {
  id: string;
  label: string;
  description: string;
  model: RemoteFile;
  mmproj: RemoteFile;
};

const SMOL = 'https://huggingface.co/ggml-org/SmolVLM2-500M-Video-Instruct-GGUF/resolve/main';
const QWEN = 'https://huggingface.co/ggml-org/Qwen3-VL-2B-Instruct-GGUF/resolve/main';
const GEMMA = 'https://huggingface.co/ggml-org/gemma-3-4b-it-GGUF/resolve/main';

/** Modelos de visión + lenguaje que corren 100 % en el dispositivo (llama.cpp). */
export const ASSISTANTS: AssistantOption[] = [
  {
    id: 'smolvlm2-500m',
    label: 'Ligero · SmolVLM2 500M',
    description: '≈550 MB. Rápido y funciona en casi cualquier móvil, pero con respuestas más simples.',
    model: {
      key: 'smol.model',
      filename: 'SmolVLM2-500M-Video-Instruct-Q8_0.gguf',
      url: `${SMOL}/SmolVLM2-500M-Video-Instruct-Q8_0.gguf`,
      sizeMB: 437,
    },
    mmproj: {
      key: 'smol.mmproj',
      filename: 'mmproj-SmolVLM2-500M-Video-Instruct-Q8_0.gguf',
      url: `${SMOL}/mmproj-SmolVLM2-500M-Video-Instruct-Q8_0.gguf`,
      sizeMB: 109,
    },
  },
  {
    id: 'qwen3vl-2b',
    label: 'Equilibrado · Qwen3-VL 2B',
    description: '≈2,3 GB. Entiende mucho mejor las fotos y el español; necesita unos 6 GB de RAM.',
    model: {
      key: 'qwen.model',
      filename: 'Qwen3-VL-2B-Instruct-Q8_0.gguf',
      url: `${QWEN}/Qwen3-VL-2B-Instruct-Q8_0.gguf`,
      sizeMB: 1834,
    },
    mmproj: {
      key: 'qwen.mmproj',
      filename: 'mmproj-Qwen3-VL-2B-Instruct-Q8_0.gguf',
      url: `${QWEN}/mmproj-Qwen3-VL-2B-Instruct-Q8_0.gguf`,
      sizeMB: 445,
    },
  },
  {
    id: 'gemma3-4b',
    label: 'Calidad · Gemma 3 4B',
    description: '≈3,3 GB. Mucho mejor en español y diagnósticos; necesita un móvil con 8 GB de RAM o más.',
    model: {
      key: 'gemma.model',
      filename: 'gemma-3-4b-it-Q4_K_M.gguf',
      url: `${GEMMA}/gemma-3-4b-it-Q4_K_M.gguf`,
      sizeMB: 2490,
    },
    mmproj: {
      key: 'gemma.mmproj',
      filename: 'mmproj-model-f16.gguf',
      url: `${GEMMA}/mmproj-model-f16.gguf`,
      sizeMB: 851,
    },
  },
];

export type DlState = {
  status: 'missing' | 'downloading' | 'ready' | 'error';
  /** 0..1 */
  progress: number;
  error?: string;
};

const ALL_FILES: RemoteFile[] = ASSISTANTS.flatMap((a) => [a.model, a.mmproj]);

let state: Record<string, DlState> = Object.fromEntries(
  ALL_FILES.map((f) => [f.key, { status: 'missing', progress: 0 } as DlState]),
);
const listeners = new Set<() => void>();
const tasks = new Map<string, { cancel(): void }>();

function setState(key: string, s: DlState) {
  state = { ...state, [key]: s };
  listeners.forEach((l) => l());
}

function modelsDir() {
  const d = new Directory(Paths.document, 'models');
  d.create({ idempotent: true, intermediates: true });
  return d;
}

export function fileOf(f: RemoteFile) {
  return new File(modelsDir(), f.filename);
}

/** Ruta nativa (sin esquema file://) que esperan llama.cpp y TFLite. */
export function nativePath(f: RemoteFile) {
  return fileOf(f).uri.replace(/^file:\/\//, '');
}

function looksComplete(f: RemoteFile, file: File) {
  return file.exists && (file.size ?? 0) >= f.sizeMB * 1_000_000 * 0.9;
}

/** Revisa en disco qué modelos están ya descargados. Llamar al arrancar. */
export function refreshModelStatus() {
  for (const f of ALL_FILES) {
    if (state[f.key].status === 'downloading') continue;
    setState(f.key, looksComplete(f, fileOf(f)) ? { status: 'ready', progress: 1 } : { status: 'missing', progress: 0 });
  }
}

export async function downloadFile(f: RemoteFile): Promise<void> {
  if (state[f.key].status === 'downloading' || state[f.key].status === 'ready') return;
  const final = fileOf(f);
  const part = new File(modelsDir(), `${f.filename}.part`);
  if (part.exists) part.delete();
  setState(f.key, { status: 'downloading', progress: 0 });
  try {
    const task = File.createDownloadTask(f.url, part, {
      onProgress: ({ bytesWritten, totalBytes }) => {
        const total = totalBytes > 0 ? totalBytes : f.sizeMB * 1_000_000;
        setState(f.key, { status: 'downloading', progress: Math.min(0.99, bytesWritten / total) });
      },
    });
    tasks.set(f.key, task);
    const out = await task.downloadAsync();
    if (!out) throw new Error('Descarga interrumpida');
    if (!looksComplete(f, part)) {
      throw new Error('El archivo descargado está incompleto. Reintenta con mejor conexión.');
    }
    if (final.exists) final.delete();
    part.rename(f.filename);
    setState(f.key, { status: 'ready', progress: 1 });
  } catch (e: any) {
    if (part.exists) part.delete();
    const cancelled = state[f.key].status !== 'downloading';
    setState(f.key, cancelled ? { status: 'missing', progress: 0 } : { status: 'error', progress: 0, error: String(e?.message ?? e) });
  } finally {
    tasks.delete(f.key);
  }
}

export function cancelDownload(f: RemoteFile) {
  const t = tasks.get(f.key);
  // Marcamos como "missing" antes de cancelar para distinguir cancelación de error.
  setState(f.key, { status: 'missing', progress: 0 });
  t?.cancel();
}

export function deleteFile(f: RemoteFile) {
  const file = fileOf(f);
  if (file.exists) file.delete();
  setState(f.key, { status: 'missing', progress: 0 });
}

export async function downloadMany(files: RemoteFile[]) {
  for (const f of files) await downloadFile(f);
}

export function useModelState(): Record<string, DlState> {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
  );
}

export function getModelState() {
  return state;
}

export function isGroupReady(files: RemoteFile[], s: Record<string, DlState> = state) {
  return files.every((f) => s[f.key]?.status === 'ready');
}
