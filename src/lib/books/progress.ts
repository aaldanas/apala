import type { SupabaseClient } from "@supabase/supabase-js";

/** Número máximo de páginas que aceptamos (el mismo límite que la base de datos). */
export const MAX_PAGES = 100000;

/** Porcentaje leído, redondeado hacia abajo para que el 100 % sea solo la última página. */
export function progressPercent(currentPage: number | null, totalPages: number | null): number | null {
  if (currentPage === null || !totalPages || totalPages <= 0) return null;
  return Math.max(0, Math.min(100, Math.floor((currentPage / totalPages) * 100)));
}

const isPage = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= MAX_PAGES;

/** Comprueba la página y, si viene, el total de páginas del libro. */
export function isValidProgress(currentPage: unknown, totalPages: unknown): boolean {
  if (!isPage(currentPage)) return false;
  if (totalPages === null || totalPages === undefined) return true;
  return isPage(totalPages) && totalPages > 0 && currentPage <= totalPages;
}

/** Guarda la página por la que vas y, si lo apuntas, cuántas páginas tiene tu edición. */
export async function saveProgress(
  supabase: SupabaseClient,
  userId: string,
  userBookId: string,
  currentPage: number,
  totalPages: number | null,
) {
  const patch: Record<string, number> = { current_page: currentPage };
  if (totalPages) patch.edition_pages = totalPages;
  const { error } = await supabase.from("user_books").update(patch).eq("id", userBookId).eq("user_id", userId);
  if (error) throw error;
}
