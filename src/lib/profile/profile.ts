/** Largo máximo de la descripción del perfil. */
export const BIO_MAX = 160;

/** Largo máximo de la foto como data URL (unos 90 KB de imagen). Coincide con la base. */
export const PHOTO_MAX_CHARS = 120_000;

const DATA_URL = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/;

/** Limpia la descripción: sin espacios sobrantes, cortada a 160 y `null` si queda vacía. */
export function cleanBio(text: string): string | null {
  const bio = text.trim().replace(/\s*\n\s*\n\s*/g, "\n\n").slice(0, BIO_MAX).trim();
  return bio || null;
}

/** ¿Es una foto que la base aceptará? */
export function isPhotoDataUrl(value: string): boolean {
  return value.length <= PHOTO_MAX_CHARS && DATA_URL.test(value);
}

/** Separa una foto guardada en su tipo y sus bytes, para servirla. */
export function decodePhotoDataUrl(value: string): { type: string; bytes: Uint8Array } | null {
  const match = DATA_URL.exec(value);
  if (!match) return null;
  return { type: match[1], bytes: Uint8Array.from(Buffer.from(match[2], "base64")) };
}
