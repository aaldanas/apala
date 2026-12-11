/** Tamaño en píxeles al que se guarda la foto de perfil (cuadrada). */
export const PHOTO_SIZE = 256;

/**
 * Recorta la imagen al cuadrado del centro, la reduce a 256 px y la devuelve como
 * JPEG en data URL. Se hace en el navegador para no subir fotos de varios megas.
 */
export async function resizePhoto(file: File, size = PHOTO_SIZE): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("no_canvas");
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.85);
}
