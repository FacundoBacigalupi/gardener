import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { loadTensorflowModel, type TensorflowModel } from 'react-native-fast-tflite';
import jpeg from 'jpeg-js';
import plantLabels from '../data/plantLabels.json';

export type Prediction = {
  label: string;
  score: number;
  /** Common names the identifier itself returned (Pl@ntNet), used when the local dictionary has none. */
  commonNames?: string[];
};

let modelPromise: Promise<TensorflowModel> | null = null;

// Iris 9 (9 MB, CC BY 4.0, brunopaiva15) bundled in the app: works offline from the first use.
// Labels follow the order of the model outputs.
const names: string[] = plantLabels;

// Preprocessing the model was evaluated with: center square -> 366 px -> 320 center crop.
const LOAD = 366;
const SIZE = 320;

async function loadModel() {
  // In a standalone APK the asset is inside the package, without a URL, and TFLite
  // can only open URLs: expo-asset copies it to a file.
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

// Views of the photo that are classified and averaged. Keep in step with `views()` in
// scripts/bench.py, which measures which set is worth its time (only the center one is
// verified so far: run the bench on your own photos before adding more).
type View = { crop: 'center' | 'tl' | 'tr' | 'bl' | 'br' | 'full'; flip?: boolean };
const VIEWS: View[] = [{ crop: 'center' }];

type Rgba = { data: Uint8Array; width: number };

async function renderRgba(source: ReturnType<typeof ImageManipulator.manipulate>, side: number): Promise<Rgba> {
  const saved = await (await source.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 1 });
  const bytes = await new File(saved.uri).bytes();
  const { data, width } = jpeg.decode(bytes, { useTArray: true, formatAsRGBA: true });
  if (width !== side) throw new Error('Unexpected image size.');
  return { data, width };
}

/** Float32 RGB in 0..255 (normalization is inside the model) of a SIZE x SIZE window of `img`. */
function toTensor(img: Rgba, x0: number, y0: number, flip: boolean): ArrayBuffer {
  const input = new Float32Array(SIZE * SIZE * 3);
  let j = 0;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = ((y0 + y) * img.width + x0 + (flip ? SIZE - 1 - x : x)) * 4;
      input[j++] = img.data[i];
      input[j++] = img.data[i + 1];
      input[j++] = img.data[i + 2];
    }
  }
  return input.buffer as ArrayBuffer;
}

/** Prepares the photo and returns the model inputs, one per view. */
async function toInputs(uri: string): Promise<ArrayBuffer[]> {
  const source = await ImageManipulator.manipulate(uri).renderAsync();
  const side = Math.min(source.width, source.height);
  const square = () => {
    const ctx = ImageManipulator.manipulate(source);
    ctx.crop({
      originX: Math.floor((source.width - side) / 2),
      originY: Math.floor((source.height - side) / 2),
      width: side,
      height: side,
    });
    return ctx;
  };

  const margin = LOAD - SIZE;
  const origin = { center: margin / 2, tl: 0, tr: margin, bl: 0, br: margin };
  const originY = { center: margin / 2, tl: 0, tr: 0, bl: margin, br: margin };

  let big: Rgba | null = null;
  let full: Rgba | null = null;
  const inputs: ArrayBuffer[] = [];
  for (const v of VIEWS) {
    if (v.crop === 'full') {
      full ??= await renderRgba(square().resize({ width: SIZE, height: SIZE }), SIZE);
      inputs.push(toTensor(full, 0, 0, !!v.flip));
    } else {
      big ??= await renderRgba(square().resize({ width: LOAD, height: LOAD }), LOAD);
      inputs.push(toTensor(big, origin[v.crop], originY[v.crop], !!v.flip));
    }
  }
  return inputs;
}

/** Identifies the species. Returns the `topK` best candidates with their probability (0..1). */
export async function classifyPlant(uri: string, topK = 3): Promise<Prediction[]> {
  const model = await getModel();
  const inputs = await toInputs(uri);

  // Average the probabilities of all the views.
  const probs = new Float32Array(names.length);
  for (const input of inputs) {
    const [out] = await model.run([input]);
    const p = new Float32Array(out);
    for (let i = 0; i < probs.length; i++) probs[i] += p[i] / inputs.length;
  }

  return Array.from(probs, (score, i) => ({ label: names[i], score }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}
