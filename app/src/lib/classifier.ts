import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { loadTensorflowModel, type TensorflowModel } from 'react-native-fast-tflite';
import jpeg from 'jpeg-js';
import plantLabels from '../data/plantLabels.json';

export type Prediction = { label: string; score: number };

let modelPromise: Promise<TensorflowModel> | null = null;

// Modelo AIY plants_V1 (5 MB) incluido en la app: funciona sin red desde el primer uso.
// Etiquetas indexadas por id; la clase 2101 es "background".
const names: string[] = plantLabels;

function getModel() {
  if (!modelPromise) {
    modelPromise = loadTensorflowModel(require('../../assets/models/plants_V1.tflite'), []).catch((e) => {
      modelPromise = null;
      throw e;
    });
  }
  return modelPromise;
}

/** Redimensiona a size×size, decodifica el JPEG y devuelve píxeles RGB intercalados. */
async function toRgb(uri: string, w: number, h: number): Promise<Uint8Array> {
  const ctx = ImageManipulator.manipulate(uri);
  ctx.resize({ width: w, height: h });
  const ref = await ctx.renderAsync();
  const saved = await ref.saveAsync({ format: SaveFormat.JPEG, compress: 1 });
  const bytes = await new File(saved.uri).bytes();
  const { data } = jpeg.decode(bytes, { useTArray: true, formatAsRGBA: true });
  const rgb = new Uint8Array(w * h * 3);
  for (let i = 0, j = 0; i < w * h * 4; i += 4) {
    rgb[j++] = data[i];
    rgb[j++] = data[i + 1];
    rgb[j++] = data[i + 2];
  }
  return rgb;
}

/**
 * Identifica la especie de la foto. Devuelve las `topK` mejores candidatas
 * (sin la clase "background"), con probabilidad normalizada 0..1.
 */
export async function classifyPlant(uri: string, topK = 3): Promise<Prediction[]> {
  const model = await getModel();
  const input = model.inputs[0];
  // Forma NHWC esperada: [1, alto, ancho, 3]
  const [, h, w] = input.shape.length === 4 ? input.shape : [1, 224, 224, 3];
  const rgb = await toRgb(uri, w, h);

  let buffer: ArrayBuffer;
  if (input.dataType === 'float32') {
    const f = new Float32Array(rgb.length);
    for (let i = 0; i < rgb.length; i++) f[i] = (rgb[i] - 127.5) / 127.5;
    buffer = f.buffer as ArrayBuffer;
  } else {
    buffer = rgb.buffer.slice(rgb.byteOffset, rgb.byteOffset + rgb.byteLength) as ArrayBuffer;
  }

  const [out] = await model.run([buffer]);
  const outType = model.outputs[0].dataType;
  const raw = outType === 'float32' ? new Float32Array(out) : new Uint8Array(out);
  // El modelo AIY cuantizado emite uint8 con escala 1/256.
  const scale = outType === 'float32' ? 1 : 256;

  const scored: Prediction[] = [];
  for (let i = 0; i < raw.length; i++) {
    const label = names[i];
    if (!label || label.toLowerCase() === 'background') continue;
    scored.push({ label, score: raw[i] / scale });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK);
}
