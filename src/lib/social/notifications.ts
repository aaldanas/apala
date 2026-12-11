import type { SupabaseClient } from "@supabase/supabase-js";

export type NotificationKind = "joined" | "liked" | "commented";

export type NotificationItem = {
  id: string;
  kind: NotificationKind;
  createdAt: string;
  read: boolean;
  actorId: string;
  actorName: string;
  actorAvatarUrl: string | null;
  bookId: string | null;
  title: string | null;
  comment: string | null;
};

export type NotificationRow = {
  id: string;
  kind: NotificationKind;
  created_at: string;
  read_at: string | null;
  actor_id: string;
  profiles: { display_name: string; avatar_url?: string | null } | null;
  activities: { user_books: { book_id: string; books: { title: string } | null } | null } | null;
  comments: { body: string } | null;
};

/**
 * Columnas de un aviso. notifications tiene dos claves ajenas a profiles (quién lo recibe
 * y quién lo provoca), así que el nombre se pide por la de quién lo provoca.
 */
export const NOTIFICATIONS_SELECT =
  "id, kind, created_at, read_at, actor_id, profiles!notifications_actor_id_fkey(display_name, avatar_url), activities(user_books(book_id, books(title))), comments(body)";

export function toNotificationItems(rows: NotificationRow[]): NotificationItem[] {
  return rows
    .filter((r) => r.kind === "joined" || r.activities?.user_books?.books)
    .map((r) => {
      const ub = r.activities?.user_books ?? null;
      return {
        id: r.id,
        kind: r.kind,
        createdAt: r.created_at,
        read: r.read_at !== null,
        actorId: r.actor_id,
        actorName: r.profiles?.display_name ?? "",
        actorAvatarUrl: r.profiles?.avatar_url ?? null,
        bookId: ub?.book_id ?? null,
        title: ub?.books?.title ?? null,
        comment: r.comments?.body ?? null,
      };
    });
}

/** Tus avisos, del más reciente al más antiguo. */
export async function getNotifications(supabase: SupabaseClient, me: string): Promise<NotificationItem[]> {
  const { data, error } = await supabase
    .from("notifications")
    .select(NOTIFICATIONS_SELECT)
    .eq("user_id", me)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return toNotificationItems((data ?? []) as unknown as NotificationRow[]);
}

/** Cuántos avisos tienes sin leer (para la insignia de la barra). */
export async function countUnread(supabase: SupabaseClient, me: string): Promise<number> {
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", me)
    .is("read_at", null);
  return count ?? 0;
}

export async function markAllRead(supabase: SupabaseClient, me: string) {
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", me)
    .is("read_at", null);
  if (error) throw error;
}
