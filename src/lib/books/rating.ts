/** Valoraciones de 0,5 a 5 estrellas, en pasos de media estrella (RF-13). */
export const RATING_STEPS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5] as const;

export function isValidRating(value: number): boolean {
  return Number.isFinite(value) && value >= 0.5 && value <= 5 && Number.isInteger(value * 2);
}

/** Formatea con coma decimal, como se escribe en castellano y en euskera: 4,5. */
export function formatRating(value: number): string {
  return String(value).replace(".", ",");
}
