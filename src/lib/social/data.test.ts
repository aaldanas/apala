import { describe, expect, it } from "vitest";
import { FEED_SELECT, toFeedItems, type ActivityRow } from "./data";

const row = (over: Partial<ActivityRow>): ActivityRow => ({
  id: "a1",
  kind: "reviewed",
  created_at: "2026-12-10T20:00:00Z",
  user_id: "ane",
  profiles: { display_name: "Ane" },
  user_books: {
    book_id: "b1",
    rating: "4.5",
    review: "Precioso.",
    review_has_spoilers: false,
    books: { title: "Obabakoak", authors: ["Bernardo Atxaga"], cover_url: null },
  },
  reactions: [{ user_id: "jon" }, { user_id: "me" }],
  comments: [
    { id: "c2", user_id: "jon", body: "¡Me lo apunto!", created_at: "2026-12-10T21:00:00Z", profiles: { display_name: "Jon" } },
    { id: "c1", user_id: "me", body: "Qué bien", created_at: "2026-12-10T20:30:00Z", profiles: { display_name: "Yo" } },
  ],
  ...over,
});

describe("toFeedItems", () => {
  it("una reseña muestra nota, texto, me gusta y comentarios en orden", () => {
    const [item] = toFeedItems([row({})], "me");
    expect(item).toMatchObject({ name: "Ane", title: "Obabakoak", rating: 4.5, review: "Precioso.", likes: 2, liked: true });
    expect(item.comments.map((c) => c.id)).toEqual(["c1", "c2"]);
  });

  it("lleva la foto de quien lo ha hecho, si tiene", () => {
    expect(toFeedItems([row({})], "me")[0].avatarUrl).toBeNull();
    const url = "/foto/ane?v=1";
    expect(toFeedItems([row({ profiles: { display_name: "Ane", avatar_url: url } })], "me")[0].avatarUrl).toBe(url);
  });

  it("empezar un libro no enseña la nota ni la reseña", () => {
    const [item] = toFeedItems([row({ kind: "started" })], "me");
    expect(item.rating).toBeNull();
    expect(item.review).toBeNull();
  });

  it("terminar un libro enseña la nota pero no la reseña (esa tiene su propia tarjeta)", () => {
    const [item] = toFeedItems([row({ kind: "finished" })], "me");
    expect(item.rating).toBe(4.5);
    expect(item.review).toBeNull();
  });

  it("descarta actividad cuyo libro ya no está", () => {
    expect(toFeedItems([row({ user_books: null })], "me")).toEqual([]);
  });

  it("sabe si no te gusta todavía", () => {
    expect(toFeedItems([row({ reactions: [] })], "me")[0]).toMatchObject({ likes: 0, liked: false });
  });
});

describe("FEED_SELECT", () => {
  it("pide el autor por su clave ajena, porque reactions crea un segundo camino a profiles", () => {
    expect(FEED_SELECT).toContain("profiles!activities_user_id_fkey(display_name, avatar_url)");
    // El único otro profiles(...) es el de los comentarios, que solo tienen un camino.
    expect(FEED_SELECT.match(/profiles\(/g)).toHaveLength(1);
    expect(FEED_SELECT).toContain("comments(id, user_id, body, created_at, profiles(display_name))");
  });
});
