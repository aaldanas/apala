import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderWithIntl } from "@/test/intl";
import type { NotificationItem } from "@/lib/social/notifications";
import { NotificationList } from "./NotificationList";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const base = { createdAt: new Date().toISOString(), actorId: "jon", actorName: "Jon", actorAvatarUrl: null, comment: null };
const items: NotificationItem[] = [
  { ...base, id: "1", kind: "commented", read: false, bookId: "b1", title: "Obabakoak", comment: "¡Me lo apunto!" },
  { ...base, id: "2", kind: "liked", read: true, bookId: "b1", title: "Obabakoak" },
  { ...base, id: "3", kind: "joined", read: true, actorId: "maite", actorName: "Maite", bookId: null, title: null },
];

describe("NotificationList", () => {
  it("cuenta qué ha pasado y enlaza al libro o a la persona", () => {
    renderWithIntl(<NotificationList initial={items} markRead={vi.fn().mockResolvedValue(true)} />);
    expect(screen.getByRole("link", { name: /Jon ha comentado lo que has hecho con «Obabakoak»/ })).toHaveAttribute("href", "/libro/b1");
    expect(screen.getByText("“¡Me lo apunto!”")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /A Jon le gusta lo que has hecho con «Obabakoak»/ })).toHaveAttribute("href", "/libro/b1");
    expect(screen.getByRole("link", { name: /Maite se ha unido a Apala/ })).toHaveAttribute("href", "/persona/maite");
    expect(screen.getAllByText("Nuevo")).toHaveLength(1);
  });

  it("al abrirla marca los avisos como leídos y actualiza la insignia", async () => {
    const markRead = vi.fn().mockResolvedValue(true);
    renderWithIntl(<NotificationList initial={items} markRead={markRead} />);
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(markRead).toHaveBeenCalledTimes(1);
  });

  it("si ya estaba todo leído, no hace nada", () => {
    const markRead = vi.fn();
    renderWithIntl(<NotificationList initial={items.slice(1)} markRead={markRead} />);
    expect(markRead).not.toHaveBeenCalled();
  });

  it("sin avisos explica qué saldrá aquí", () => {
    renderWithIntl(<NotificationList initial={[]} markRead={vi.fn()} />);
    expect(screen.getByText(/Aún no tienes avisos/)).toBeInTheDocument();
  });
});
