import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

/**
 * Reduce la foto (lado largo ≤ maxSide) y la guarda en el almacenamiento
 * persistente de la app. Las URIs del selector/cámara viven en caché y el
 * sistema puede borrarlas.
 */
export async function savePhoto(uri: string, maxSide = 768): Promise<string> {
  const ctx = ImageManipulator.manipulate(uri);
  const ref = await ctx.renderAsync();
  const landscape = ref.width >= ref.height;
  const ctx2 = ImageManipulator.manipulate(uri);
  ctx2.resize(landscape ? { width: Math.min(maxSide, ref.width) } : { height: Math.min(maxSide, ref.height) });
  const out = await (await ctx2.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });

  const dir = new Directory(Paths.document, 'photos');
  dir.create({ idempotent: true, intermediates: true });
  const dest = new File(dir, `${Date.now()}.jpg`);
  new File(out.uri).copy(dest);
  return dest.uri;
}
