import type { SupabaseClient } from "@supabase/supabase-js";
import type { CatalogBook } from "./openlibrary";
import { positionFor, type ShelfStatus } from "./shelves";

/** Un libro en la apala del usuario, tal como lo necesita la interfaz. */
export type ShelfItem = {
  id: string;
  bookId: string;
  status: ShelfStatus;
  position: number;
  title: string;
  authors: string[];
  coverUrl: string | null;
  /** Páginas de tu edición si las indicaste; si no, las del catálogo. */
  pages: number | null;
  externalId: string | null;
};

type Row = {
  id: string;
  book_id: string;
  status: ShelfStatus;
  position: number;
  edition_pages: number | null;
  books: { title: string; authors: string[]; cover_url: string | null; page_count: number | null; external_id: string | null };
};

export async function getMyShelf(supabase: SupabaseClient, userId: string): Promise<ShelfItem[]> {
  const { data, error } = await supabase
    .from("user_books")
    .select("id, book_id, status, position, edition_pages, books(title, authors, cover_url, page_count, external_id)")
    .eq("user_id", userId)
    .order("position");
  if (error) throw error;
  return ((data ?? []) as unknown as Row[]).map((r) => ({
    id: r.id,
    bookId: r.book_id,
    status: r.status,
    position: r.position,
    title: r.books.title,
    authors: r.books.authors,
    coverUrl: r.books.cover_url,
    pages: r.edition_pages ?? r.books.page_count,
    externalId: r.books.external_id,
  }));
}

/** Guarda el libro en el catálogo compartido (si no estaba) y lo añade a la apala. */
export async function addToShelf(
  supabase: SupabaseClient,
  userId: string,
  book: CatalogBook,
  status: ShelfStatus = "want",
): Promise<"added" | "exists"> {
  const { data: existing } = await supabase
    .from("books")
    .select("id")
    .eq("source", "openlibrary")
    .eq("external_id", book.externalId)
    .maybeSingle();

  let bookId = existing?.id as string | undefined;
  if (!bookId) {
    const { data, error } = await supabase
      .from("books")
      .insert({
        title: book.title,
        authors: book.authors,
        published_year: book.year,
        page_count: book.pages,
        cover_url: book.coverUrl,
        isbn13: book.isbn13,
        source: "openlibrary",
        external_id: book.externalId,
        created_by: userId,
      })
      .select("id")
      .single();
    if (error) throw error;
    bookId = data.id as string;
  }

  const mine = await getMyShelf(supabase, userId);
  const { error } = await supabase.from("user_books").insert({
    user_id: userId,
    book_id: bookId,
    status,
    position: positionFor(mine, "", status, null),
  });
  if (error?.code === "23505") return "exists";
  if (error) throw error;
  return "added";
}

export type MoveExtras = { editionPages?: number; leftAtPage?: number; leftAtPercent?: number };

/** Cambia un libro de balda (al final de la nueva) con los datos que pide cada estado. */
export async function moveToShelf(
  supabase: SupabaseClient,
  userId: string,
  userBookId: string,
  status: ShelfStatus,
  extras: MoveExtras = {},
) {
  const mine = await getMyShelf(supabase, userId);
  const today = new Date().toISOString().slice(0, 10);
  const patch: Record<string, unknown> = { status, position: positionFor(mine, userBookId, status, null) };
  if (status === "reading") {
    patch.started_on = today;
    if (extras.editionPages) patch.edition_pages = extras.editionPages;
  }
  if (status === "read") patch.finished_on = today;
  if (status === "left") {
    patch.left_at_page = extras.leftAtPage ?? null;
    patch.left_at_percent = extras.leftAtPage == null ? (extras.leftAtPercent ?? null) : null;
  }
  const { error } = await supabase.from("user_books").update(patch).eq("id", userBookId).eq("user_id", userId);
  if (error) throw error;
}

/** Recoloca un libro dentro de su balda, justo antes de `beforeId` (o al final). */
export async function reorderInShelf(
  supabase: SupabaseClient,
  userId: string,
  userBookId: string,
  beforeId: string | null,
) {
  const mine = await getMyShelf(supabase, userId);
  const book = mine.find((b) => b.id === userBookId);
  if (!book) return;
  const position = positionFor(mine, userBookId, book.status, beforeId);
  const { error } = await supabase.from("user_books").update({ position }).eq("id", userBookId).eq("user_id", userId);
  if (error) throw error;
}

/** Quita un libro de la apala (con su nota, reseña y actividad). El libro sigue en el catálogo compartido. */
export async function removeFromShelf(supabase: SupabaseClient, userId: string, userBookId: string) {
  const { error } = await supabase.from("user_books").delete().eq("id", userBookId).eq("user_id", userId);
  if (error) throw error;
}

/** Guarda un libro que no está en el catálogo (source «manual») y lo pone en «Quiero leer». Devuelve su id. */
export async function addManualToShelf(
  supabase: SupabaseClient,
  userId: string,
  book: { title: string; authors: string[]; year: number | null; pages: number | null },
): Promise<string> {
  const { data, error } = await supabase
    .from("books")
    .insert({
      title: book.title,
      authors: book.authors,
      published_year: book.year,
      page_count: book.pages,
      source: "manual",
      created_by: userId,
    })
    .select("id")
    .single();
  if (error) throw error;

  const mine = await getMyShelf(supabase, userId);
  const { error: shelfError } = await supabase.from("user_books").insert({
    user_id: userId,
    book_id: data.id,
    status: "want",
    position: positionFor(mine, "", "want", null),
  });
  if (shelfError) throw shelfError;
  return data.id as string;
}
