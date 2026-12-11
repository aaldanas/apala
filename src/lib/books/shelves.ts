/** Estados de un libro en la apala (RF-07). */
export const SHELF_STATUSES = ["reading", "want", "read", "left"] as const;
export type ShelfStatus = (typeof SHELF_STATUSES)[number];

/** Orden de las baldas en pantalla (como en las maquetas). */
export const SHELF_ORDER: ShelfStatus[] = ["reading", "want", "read", "left"];

export type ShelfBook = {
  id: string;
  status: ShelfStatus;
  /** Orden dentro de la balda; se guarda como número con decimales para reordenar sin reescribir toda la balda. */
  position: number;
};

/** Libros de una balda, ordenados por posición. */
export function shelfOf<T extends ShelfBook>(books: T[], status: ShelfStatus): T[] {
  return books.filter((b) => b.status === status).sort((a, b) => a.position - b.position);
}

/**
 * Posición para colocar un libro justo antes de `beforeId` en la balda `status`,
 * o al final si `beforeId` es null (RF-10). Devuelve el punto medio entre vecinos.
 */
export function positionFor(
  books: ShelfBook[],
  movingId: string,
  status: ShelfStatus,
  beforeId: string | null,
): number {
  const shelf = shelfOf(books, status).filter((b) => b.id !== movingId);
  if (shelf.length === 0) return 1;
  if (beforeId === null) return shelf[shelf.length - 1].position + 1;

  const index = shelf.findIndex((b) => b.id === beforeId);
  if (index === -1) return shelf[shelf.length - 1].position + 1;
  if (index === 0) return shelf[0].position - 1;
  return (shelf[index - 1].position + shelf[index].position) / 2;
}

/** Mueve un libro (de balda y/o de sitio) y devuelve la lista nueva, sin mutar la original. */
export function moveBook<T extends ShelfBook>(
  books: T[],
  movingId: string,
  status: ShelfStatus,
  beforeId: string | null = null,
): T[] {
  const position = positionFor(books, movingId, status, beforeId);
  return books.map((b) => (b.id === movingId ? { ...b, status, position } : b));
}

/** Porcentaje leído cuando se deja un libro por una página concreta (RF-07). */
export function percentAt(page: number, totalPages: number): number {
  if (totalPages <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((page / totalPages) * 100)));
}
