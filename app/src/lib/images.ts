import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

/**
 * Shrinks the photo (long side ≤ maxSide) and saves it to the app's persistent
 * storage. Picker/camera URIs live in the cache and the
 * system may delete them.
 */
export async function savePhoto(uri: string, maxSide = 768): Promise<string> {
  // maxWidth/maxHeight shrink the image while decoding: a 12 MP photo
  // is never fully loaded into memory.
  const ctx = ImageManipulator.manipulate(uri, { maxWidth: maxSide, maxHeight: maxSide });
  const out = await (await ctx.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.85 });

  const dir = new Directory(Paths.document, 'photos');
  dir.create({ idempotent: true, intermediates: true });
  const dest = new File(dir, `${Date.now()}.jpg`);
  await new File(out.uri).copy(dest); // copy is asynchronous
  return dest.uri;
}

/**
 * Working copy for framing: already rotated to match the camera and of manageable
 * size, but with enough resolution to crop a part.
 */
export async function preparePhoto(uri: string, maxSide = 2048) {
  const ctx = ImageManipulator.manipulate(uri, { maxWidth: maxSide, maxHeight: maxSide });
  const out = await (await ctx.renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.95 });
  return { uri: out.uri, width: out.width, height: out.height };
}
