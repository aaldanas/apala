import type { SupabaseClient } from "@supabase/supabase-js";
import type { ShelfStatus } from "@/lib/books/shelves";

export type Person = { id: string; name: string; readCount: number; following: boolean };

/** Miembros de Apala (menos tú), filtrados por nombre, con si ya los sigues (RF-16). */
export async function searchPeople(supabase: SupabaseClient, me: string, query: string): Promise<Person[]> {
  let request = supabase.from("profiles").select("id, display_name").neq("id", me).order("display_name").limit(50);
  const q = query.trim();
  if (q) request = request.ilike("display_name", `%${q.replace(/[%_]/g, "")}%`);
  const { data: people, error } = await request;
  if (error) throw error;
  const ids = (people ?? []).map((p) => p.id);
  if (ids.length === 0) return [];

  const [{ data: follows }, { data: reads }] = await Promise.all([
    supabase.from("follows").select("followed_id").eq("follower_id", me).in("followed_id", ids),
    supabase.from("user_books").select("user_id").eq("status", "read").in("user_id", ids),
  ]);
  const followed = new Set((follows ?? []).map((f) => f.followed_id));
  const counts = new Map<string, number>();
  for (const r of reads ?? []) counts.set(r.user_id, (counts.get(r.user_id) ?? 0) + 1);

  return (people ?? []).map((p) => ({
    id: p.id,
    name: p.display_name,
    readCount: counts.get(p.id) ?? 0,
    following: followed.has(p.id),
  }));
}

export async function setFollowing(supabase: SupabaseClient, me: string, other: string, follow: boolean) {
  const { error } = follow
    ? await supabase.from("follows").upsert({ follower_id: me, followed_id: other }, { ignoreDuplicates: true })
    : await supabase.from("follows").delete().eq("follower_id", me).eq("followed_id", other);
  if (error) throw error;
}

export type ProfileBook = {
  id: string;
  bookId: string;
  status: ShelfStatus;
  position: number;
  title: string;
  authors: string[];
  pages: number | null;
};

export type PersonProfile = {
  id: string;
  name: string;
  bio: string | null;
  avatarUrl: string | null;
  following: boolean;
  followers: number;
  followingCount: number;
  books: ProfileBook[];
};

/** Perfil de otro miembro: contadores, si lo sigues y su apala (solo lectura). */
export async function getPersonProfile(supabase: SupabaseClient, me: string, id: string): Promise<PersonProfile | null> {
  const { data: profile } = await supabase.from("profiles").select("id, display_name, bio, avatar_url").eq("id", id).maybeSingle();
  if (!profile) return null;

  const [followers, followingCount, mine, books] = await Promise.all([
    supabase.from("follows").select("follower_id", { count: "exact", head: true }).eq("followed_id", id),
    supabase.from("follows").select("followed_id", { count: "exact", head: true }).eq("follower_id", id),
    supabase.from("follows").select("followed_id").eq("follower_id", me).eq("followed_id", id).maybeSingle(),
    supabase.from("user_books").select("id, book_id, status, position, edition_pages, books(title, authors, page_count)").eq("user_id", id).order("position"),
  ]);

  type Row = {
    id: string;
    book_id: string;
    status: ShelfStatus;
    position: number;
    edition_pages: number | null;
    books: { title: string; authors: string[]; page_count: number | null };
  };
  return {
    id: profile.id,
    name: profile.display_name,
    bio: profile.bio,
    avatarUrl: profile.avatar_url,
    following: !!mine.data,
    followers: followers.count ?? 0,
    followingCount: followingCount.count ?? 0,
    books: ((books.data ?? []) as unknown as Row[]).map((r) => ({
      id: r.id,
      bookId: r.book_id,
      status: r.status,
      position: r.position,
      title: r.books.title,
      authors: r.books.authors,
      pages: r.edition_pages ?? r.books.page_count,
    })),
  };
}

export type ActivityKind = "wants" | "started" | "finished" | "left" | "reviewed";

export type FeedComment = { id: string; userId: string; name: string; body: string; createdAt: string };

export type FeedItem = {
  id: string;
  kind: ActivityKind;
  createdAt: string;
  userId: string;
  name: string;
  avatarUrl: string | null;
  bookId: string;
  title: string;
  authors: string[];
  coverUrl: string | null;
  rating: number | null;
  review: string | null;
  spoiler: boolean;
  likes: number;
  liked: boolean;
  comments: FeedComment[];
};

export type ActivityRow = {
  id: string;
  kind: ActivityKind;
  created_at: string;
  user_id: string;
  profiles: { display_name: string; avatar_url?: string | null } | null;
  user_books: {
    book_id: string;
    rating: number | string | null;
    review: string | null;
    review_has_spoilers: boolean;
    books: { title: string; authors: string[]; cover_url: string | null } | null;
  } | null;
  reactions: { user_id: string }[];
  comments: { id: string; user_id: string; body: string; created_at: string; profiles: { display_name: string } | null }[];
};

/** Convierte las filas de actividad en tarjetas del feed. Solo las reseñas muestran el texto de la reseña. */
export function toFeedItems(rows: ActivityRow[], me: string): FeedItem[] {
  return rows
    .filter((r) => r.user_books?.books)
    .map((r) => {
      const ub = r.user_books!;
      const showsOpinion = r.kind === "reviewed" || r.kind === "finished";
      return {
        id: r.id,
        kind: r.kind,
        createdAt: r.created_at,
        userId: r.user_id,
        name: r.profiles?.display_name ?? "",
        avatarUrl: r.profiles?.avatar_url ?? null,
        bookId: ub.book_id,
        title: ub.books!.title,
        authors: ub.books!.authors,
        coverUrl: ub.books!.cover_url,
        rating: showsOpinion && ub.rating !== null ? Number(ub.rating) : null,
        review: r.kind === "reviewed" ? ub.review : null,
        spoiler: ub.review_has_spoilers,
        likes: r.reactions.length,
        liked: r.reactions.some((x) => x.user_id === me),
        comments: [...r.comments]
          .sort((a, b) => a.created_at.localeCompare(b.created_at))
          .map((c) => ({ id: c.id, userId: c.user_id, name: c.profiles?.display_name ?? "", body: c.body, createdAt: c.created_at })),
      };
    });
}

/**
 * Columnas del feed. `reactions` une activities y profiles (su clave es activity_id + user_id),
 * así que PostgREST ve dos caminos de activities a profiles y rechaza `profiles(...)` sin más
 * (PGRST201). Por eso el autor se pide por su clave ajena: activities_user_id_fkey.
 */
export const FEED_SELECT =
  "id, kind, created_at, user_id, profiles!activities_user_id_fkey(display_name, avatar_url), user_books(book_id, rating, review, review_has_spoilers, books(title, authors, cover_url)), reactions(user_id), comments(id, user_id, body, created_at, profiles(display_name))";

/** Actividad reciente de la gente a la que sigues (RF-17). */
export async function getFeed(supabase: SupabaseClient, me: string): Promise<FeedItem[]> {
  const { data: follows } = await supabase.from("follows").select("followed_id").eq("follower_id", me);
  const ids = (follows ?? []).map((f) => f.followed_id);
  if (ids.length === 0) return [];

  const { data, error } = await supabase
    .from("activities")
    .select(FEED_SELECT)
    .in("user_id", ids)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return toFeedItems((data ?? []) as unknown as ActivityRow[], me);
}

export async function setReaction(supabase: SupabaseClient, me: string, activityId: string, on: boolean) {
  const { error } = on
    ? await supabase.from("reactions").upsert({ activity_id: activityId, user_id: me }, { ignoreDuplicates: true })
    : await supabase.from("reactions").delete().eq("activity_id", activityId).eq("user_id", me);
  if (error) throw error;
}

export async function addComment(supabase: SupabaseClient, me: string, activityId: string, body: string) {
  const text = body.trim().slice(0, 1000);
  if (!text) return null;
  const { data, error } = await supabase
    .from("comments")
    .insert({ activity_id: activityId, user_id: me, body: text })
    .select("id, created_at")
    .single();
  if (error) throw error;
  return data as { id: string; created_at: string };
}

export async function deleteComment(supabase: SupabaseClient, me: string, commentId: string) {
  const { error } = await supabase.from("comments").delete().eq("id", commentId).eq("user_id", me);
  if (error) throw error;
}
