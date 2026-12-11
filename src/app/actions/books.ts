"use server";

import { revalidatePath } from "next/cache";
import { getViewer } from "@/lib/auth/viewer";
import { addExistingBook, saveReview, type ReviewInput } from "@/lib/books/book-data";
import type { CatalogBook } from "@/lib/books/openlibrary";
import { addToShelf, moveToShelf, removeFromShelf, reorderInShelf, type MoveExtras } from "@/lib/books/shelf-data";
import { isValidRating } from "@/lib/books/rating";
import { SHELF_STATUSES, type ShelfStatus } from "@/lib/books/shelves";
import { createClient } from "@/lib/supabase/server";

async function member() {
  const viewer = await getViewer();
  if (viewer.state !== "member") throw new Error("not_member");
  return { userId: viewer.userId, supabase: await createClient() };
}

function isStatus(value: unknown): value is ShelfStatus {
  return typeof value === "string" && (SHELF_STATUSES as readonly string[]).includes(value);
}

export async function addBook(book: CatalogBook): Promise<"added" | "exists" | "error"> {
  try {
    const { userId, supabase } = await member();
    const result = await addToShelf(supabase, userId, book, "want");
    revalidatePath("/apala");
    return result;
  } catch {
    return "error";
  }
}

export async function moveBookTo(userBookId: string, status: ShelfStatus, extras: MoveExtras = {}) {
  if (!isStatus(status)) return;
  const { userId, supabase } = await member();
  await moveToShelf(supabase, userId, userBookId, status, extras);
  revalidatePath("/apala");
}

export async function reorderBook(userBookId: string, beforeId: string | null) {
  const { userId, supabase } = await member();
  await reorderInShelf(supabase, userId, userBookId, beforeId);
  revalidatePath("/apala");
}

export async function removeBook(userBookId: string) {
  const { userId, supabase } = await member();
  await removeFromShelf(supabase, userId, userBookId);
  revalidatePath("/apala");
}

export async function saveMyReview(userBookId: string, bookId: string, input: ReviewInput): Promise<"saved" | "error"> {
  if (input.rating !== null && !isValidRating(input.rating)) return "error";
  try {
    const { userId, supabase } = await member();
    await saveReview(supabase, userId, userBookId, input);
    revalidatePath(`/libro/${bookId}`);
    return "saved";
  } catch {
    return "error";
  }
}

export async function addFromCatalog(bookId: string) {
  const { userId, supabase } = await member();
  await addExistingBook(supabase, userId, bookId);
  revalidatePath(`/libro/${bookId}`);
  revalidatePath("/apala");
}
