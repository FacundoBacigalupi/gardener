import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

/**
 * Reduce la foto (lado largo ≤ maxSide) y la guarda en el almacenamiento
 * persistente de la app. Las URIs del selector/cámara viven en caché y el
 * sistema puede borrarlas.
 */
export async function savePhoto(uri: string, maxSide = 768): Promise<string> {
  // maxWidth/maxHeight reducen la imagen al decodificarla: una foto de 12 MP
  // nunca se carga entera en memoria.
  const ctx = ImageManipulator.manipulate(uri, { maxWidth: maxSide, maxHeight: maxSide });
  const out = await (await ctx.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });

  const dir = new Directory(Paths.document, 'photos');
  dir.create({ idempotent: true, intermediates: true });
  const dest = new File(dir, `${Date.now()}.jpg`);
  await new File(out.uri).copy(dest); // copy es asíncrono
  return dest.uri;
}

/**
 * Copia de trabajo para encuadrar: ya girada según la cámara y con un tamaño
 * manejable, pero con resolución suficiente para recortar una parte.
 */
export async function preparePhoto(uri: string, maxSide = 2048) {
  const ctx = ImageManipulator.manipulate(uri, { maxWidth: maxSide, maxHeight: maxSide });
  const out = await (await ctx.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.95 });
  return { uri: out.uri, width: out.width, height: out.height };
}
