import { describe, expect, it } from "vitest";
import { NOTIFICATIONS_SELECT, toNotificationItems, type NotificationRow } from "./notifications";

const row = (over: Partial<NotificationRow>): NotificationRow => ({
  id: "n1",
  kind: "liked",
  created_at: "2026-12-11T07:00:00Z",
  read_at: null,
  actor_id: "jon",
  profiles: { display_name: "Jon" },
  activities: { user_books: { book_id: "b1", books: { title: "Obabakoak" } } },
  comments: null,
  ...over,
});

describe("toNotificationItems", () => {
  it("un me gusta lleva quién, el libro y si está leído", () => {
    expect(toNotificationItems([row({})])).toEqual([
      {
        id: "n1",
        kind: "liked",
        createdAt: "2026-12-11T07:00:00Z",
        read: false,
        actorId: "jon",
        actorName: "Jon",
        actorAvatarUrl: null,
        bookId: "b1",
        title: "Obabakoak",
        comment: null,
      },
    ]);
  });

  it("un comentario lleva su texto", () => {
    const [item] = toNotificationItems([row({ kind: "commented", comments: { body: "¡Me lo apunto!" }, read_at: "2026-12-11T08:00:00Z" })]);
    expect(item.comment).toBe("¡Me lo apunto!");
    expect(item.read).toBe(true);
  });

  it("alguien nuevo no tiene libro", () => {
    const [item] = toNotificationItems([row({ kind: "joined", activities: null })]);
    expect(item).toMatchObject({ kind: "joined", bookId: null, title: null });
  });

  it("descarta avisos cuyo libro ya no está", () => {
    expect(toNotificationItems([row({ activities: null })])).toEqual([]);
  });
});

describe("NOTIFICATIONS_SELECT", () => {
  it("pide el nombre de quien provoca el aviso, no de quien lo recibe", () => {
    expect(NOTIFICATIONS_SELECT).toContain("profiles!notifications_actor_id_fkey(display_name, avatar_url)");
  });
});
