import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { loadTensorflowModel, type TensorflowModel } from 'react-native-fast-tflite';
import jpeg from 'jpeg-js';
import plantLabels from '../data/plantLabels.json';

export type Prediction = { label: string; score: number };

let modelPromise: Promise<TensorflowModel> | null = null;

// Iris 9 (9 MB, CC BY 4.0, brunopaiva15) incluido en la app: funciona sin red desde el primer uso.
// Las etiquetas van en el orden de las salidas del modelo.
const names: string[] = plantLabels;

// Preprocesado con el que se evaluó el modelo: cuadrado central -> 366 px -> recorte central de 320.
const LOAD = 366;
const SIZE = 320;

async function loadModel() {
  // En un APK independiente el asset va dentro del paquete, sin URL, y TFLite
  // solo sabe abrir URLs: expo-asset lo copia a un archivo.
  const asset = await Asset.fromModule(require('../../assets/models/iris9.tflite')).downloadAsync();
  if (!asset.localUri) throw new Error('No se pudo abrir el identificador de plantas.');
  return loadTensorflowModel({ url: asset.localUri }, []);
}

function getModel() {
  if (!modelPromise) {
    modelPromise = loadModel().catch((e) => {
      modelPromise = null;
      throw e;
    });
  }
  return modelPromise;
}

/** Prepara la foto y devuelve sus píxeles como RGB float32 en 0..255 (la normalización va dentro del modelo). */
async function toInput(uri: string): Promise<ArrayBuffer> {
  const source = await ImageManipulator.manipulate(uri).renderAsync();
  const side = Math.min(source.width, source.height);
  const margin = (LOAD - SIZE) / 2;

  const ctx = ImageManipulator.manipulate(source);
  ctx.crop({
    originX: Math.floor((source.width - side) / 2),
    originY: Math.floor((source.height - side) / 2),
    width: side,
    height: side,
  });
  ctx.resize({ width: LOAD, height: LOAD });
  ctx.crop({ originX: margin, originY: margin, width: SIZE, height: SIZE });
  const saved = await (await ctx.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 1 });

  const bytes = await new File(saved.uri).bytes();
  const { data } = jpeg.decode(bytes, { useTArray: true, formatAsRGBA: true });
  const input = new Float32Array(SIZE * SIZE * 3);
  for (let i = 0, j = 0; i < SIZE * SIZE * 4; i += 4) {
    input[j++] = data[i];
    input[j++] = data[i + 1];
    input[j++] = data[i + 2];
  }
  return input.buffer as ArrayBuffer;
}

/** Identifica la especie. Devuelve las `topK` mejores candidatas con su probabilidad (0..1). */
export async function classifyPlant(uri: string, topK = 3): Promise<Prediction[]> {
  const model = await getModel();
  const [out] = await model.run([await toInput(uri)]);
  const probs = new Float32Array(out);

  return Array.from(probs, (score, i) => ({ label: names[i], score }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}
