import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { FeedItem } from "@/lib/social/data";
import { renderWithIntl } from "@/test/intl";
import { FeedCard } from "./FeedCard";

const item: FeedItem = {
  id: "a1",
  kind: "reviewed",
  createdAt: new Date(Date.now() - 2 * 3600_000).toISOString(),
  userId: "ane",
  name: "Ane",
  avatarUrl: null,
  bookId: "b1",
  title: "Obabakoak",
  authors: ["Bernardo Atxaga"],
  coverUrl: null,
  rating: 4.5,
  review: "Precioso.",
  spoiler: false,
  likes: 1,
  liked: false,
  comments: [],
};

function setup(over: Partial<FeedItem> = {}) {
  const react = vi.fn().mockResolvedValue(true);
  const comment = vi.fn().mockImplementation(async (_id: string, body: string) => ({
    id: "c9", userId: "me", name: "Yo", body, createdAt: new Date().toISOString(),
  }));
  const uncomment = vi.fn().mockResolvedValue(true);
  renderWithIntl(<FeedCard item={{ ...item, ...over }} me="me" react={react} comment={comment} uncomment={uncomment} />);
  return { react, comment, uncomment, user: userEvent.setup() };
}

describe("FeedCard", () => {
  it("cuenta quién hizo qué, con nota y reseña", () => {
    setup();
    expect(screen.getByText("ha reseñado")).toBeInTheDocument();
    expect(screen.getByLabelText("4,5 de 5 estrellas")).toBeInTheDocument();
    expect(screen.getByText("Precioso.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ane" })).toHaveAttribute("href", "/persona/ane");
  });

  it("me gusta suma y se puede quitar", async () => {
    const { user, react } = setup();
    await user.click(screen.getByRole("button", { name: "Me gusta, 1" }));
    expect(react).toHaveBeenCalledWith("a1", true);
    expect(screen.getByRole("button", { name: "Me gusta, 2" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Me gusta, 2" }));
    expect(react).toHaveBeenLastCalledWith("a1", false);
  });

  it("comenta y borra su comentario", async () => {
    const { user, comment, uncomment } = setup();
    await user.click(screen.getByRole("button", { name: "Comentarios, 0" }));
    await user.type(screen.getByLabelText("Escribe un comentario"), "¡Me lo apunto!");
    await user.click(screen.getByRole("button", { name: "Enviar" }));
    expect(comment).toHaveBeenCalledWith("a1", "¡Me lo apunto!");
    expect(await screen.findByText("¡Me lo apunto!")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Borrar comentario" }));
    expect(uncomment).toHaveBeenCalledWith("c9");
  });

  it("las reseñas con spoiler salen ocultas", () => {
    setup({ spoiler: true });
    expect(screen.queryByText("Precioso.")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Contiene spoilers. Toca para leer." })).toBeInTheDocument();
  });
});
