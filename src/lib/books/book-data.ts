import type { SupabaseClient } from "@supabase/supabase-js";
import type { ShelfStatus } from "./shelves";

export type FriendReading = {
  userId: string;
  name: string;
  status: ShelfStatus;
  rating: number | null;
  review: string | null;
  spoiler: boolean;
};

export type MyReading = {
  id: string;
  status: ShelfStatus;
  rating: number | null;
  review: string | null;
  spoiler: boolean;
  editionPages: number | null;
  currentPage: number | null;
  startedOn: string | null;
  finishedOn: string | null;
};

export type BookDetail = {
  id: string;
  title: string;
  authors: string[];
  year: number | null;
  pages: number | null;
  coverUrl: string | null;
  mine: MyReading | null;
  friends: FriendReading[];
};

type ReadingRow = {
  id: string;
  user_id: string;
  status: ShelfStatus;
  rating: number | string | null;
  review: string | null;
  review_has_spoilers: boolean;
  edition_pages: number | null;
  current_page: number | null;
  started_on: string | null;
  finished_on: string | null;
  profiles: { display_name: string } | null;
};

const toNumber = (value: number | string | null) => (value === null ? null : Number(value));

/** Ficha de un libro: sus datos, tu lectura y la de los demás miembros (RF-05). */
export async function getBookDetail(supabase: SupabaseClient, bookId: string, userId: string): Promise<BookDetail | null> {
  const { data: book } = await supabase
    .from("books")
    .select("id, title, authors, published_year, page_count, cover_url")
    .eq("id", bookId)
    .maybeSingle();
  if (!book) return null;

  const { data, error } = await supabase
    .from("user_books")
    .select("id, user_id, status, rating, review, review_has_spoilers, edition_pages, current_page, started_on, finished_on, profiles(display_name)")
    .eq("book_id", bookId);
  if (error) throw error;
  const rows = (data ?? []) as unknown as ReadingRow[];

  const mineRow = rows.find((r) => r.user_id === userId);
  return {
    id: book.id,
    title: book.title,
    authors: book.authors ?? [],
    year: book.published_year,
    pages: mineRow?.edition_pages ?? book.page_count,
    coverUrl: book.cover_url,
    mine: mineRow
      ? {
          id: mineRow.id,
          status: mineRow.status,
          rating: toNumber(mineRow.rating),
          review: mineRow.review,
          spoiler: mineRow.review_has_spoilers,
          editionPages: mineRow.edition_pages,
          currentPage: mineRow.current_page,
          startedOn: mineRow.started_on,
          finishedOn: mineRow.finished_on,
        }
      : null,
    friends: rows
      .filter((r) => r.user_id !== userId && r.status !== "want")
      .map((r) => ({
        userId: r.user_id,
        name: r.profiles?.display_name ?? "",
        status: r.status,
        rating: toNumber(r.rating),
        review: r.review,
        spoiler: r.review_has_spoilers,
      })),
  };
}

export type ReviewInput = { rating: number | null; review: string; spoiler: boolean };

/** Guarda tu nota y tu reseña. Una reseña vacía se borra. */
export async function saveReview(supabase: SupabaseClient, userId: string, userBookId: string, input: ReviewInput) {
  const review = input.review.trim();
  const { error } = await supabase
    .from("user_books")
    .update({
      rating: input.rating,
      review: review.length ? review.slice(0, 5000) : null,
      review_has_spoilers: review.length ? input.spoiler : false,
    })
    .eq("id", userBookId)
    .eq("user_id", userId);
  if (error) throw error;
}

/** Añade a tu apala, en «Quiero leer», un libro que ya está en el catálogo compartido. */
export async function addExistingBook(supabase: SupabaseClient, userId: string, bookId: string) {
  const { data: last } = await supabase
    .from("user_books")
    .select("position")
    .eq("user_id", userId)
    .eq("status", "want")
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { error } = await supabase
    .from("user_books")
    .insert({ user_id: userId, book_id: bookId, status: "want", position: (last?.position ?? 0) + 1 });
  if (error && error.code !== "23505") throw error;
}
