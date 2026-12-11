import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ShelfItem } from "@/lib/books/shelf-data";
import { renderWithIntl } from "@/test/intl";
import { Shelves } from "./Shelves";

const items: ShelfItem[] = [
  { id: "obaba", bookId: "b1", status: "reading", position: 1, title: "Obabakoak", authors: ["Bernardo Atxaga"], coverUrl: null, pages: 360, externalId: "/works/1" },
  { id: "patria", bookId: "b2", status: "want", position: 1, title: "Patria", authors: ["Fernando Aramburu"], coverUrl: null, pages: 650, externalId: "/works/2" },
  { id: "nada", bookId: "b3", status: "want", position: 2, title: "Nada", authors: ["Carmen Laforet"], coverUrl: null, pages: null, externalId: "/works/3" },
];

function setup() {
  const move = vi.fn().mockResolvedValue(undefined);
  const reorder = vi.fn().mockResolvedValue(undefined);
  const remove = vi.fn().mockResolvedValue(undefined);
  renderWithIntl(<Shelves items={items} move={move} reorder={reorder} remove={remove} />);
  return { move, reorder, remove, user: userEvent.setup() };
}

const shelf = (name: string) => screen.getByRole("region", { name });

async function openMenu(user: ReturnType<typeof userEvent.setup>, title: string) {
  await user.click(screen.getByRole("button", { name: new RegExp(`^${title},`) }));
  await user.click(screen.getByRole("button", { name: new RegExp(`^${title}\\. `) }));
  return screen.getByRole("dialog", { name: title });
}

describe("Shelves", () => {
  it("muestra las cuatro baldas con sus libros", () => {
    setup();
    expect(within(shelf("Leyendo")).getByText("1 libro")).toBeInTheDocument();
    expect(within(shelf("Quiero leer")).getByText("2 libros")).toBeInTheDocument();
    expect(within(shelf("Leído")).getByText("Nada por aquí")).toBeInTheDocument();
    expect(within(shelf("Dejados")).getByText("Ningún libro")).toBeInTheDocument();
  });

  it("al tocar un lomo gira y enseña la portada; al tocarla abre el menú", async () => {
    const { user } = setup();
    const dialog = await openMenu(user, "Patria");
    expect(within(dialog).getByRole("button", { name: "Quiero leer" })).toHaveAttribute("aria-pressed", "true");
    expect(within(dialog).getByRole("link", { name: "Valorar" })).toHaveAttribute("href", "/libro/b2/cuaderno");
    expect(within(dialog).getByRole("link", { name: "Ver ficha" })).toHaveAttribute("href", "/libro/b2");
  });

  it("al empezar un libro pregunta si la edición tiene esas páginas", async () => {
    const { user, move } = setup();
    const dialog = await openMenu(user, "Patria");
    await user.click(within(dialog).getByRole("button", { name: "Leyendo" }));
    expect(within(dialog).getByText("¿Tu edición tiene 650 páginas?")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Sí, empezar" }));

    expect(move).toHaveBeenCalledWith("patria", "reading", {});
    expect(within(shelf("Leyendo")).getByText("2 libros")).toBeInTheDocument();
  });

  it("si la edición es distinta, se escriben sus páginas", async () => {
    const { user, move } = setup();
    const dialog = await openMenu(user, "Patria");
    await user.click(within(dialog).getByRole("button", { name: "Leyendo" }));
    await user.click(within(dialog).getByRole("button", { name: "No, cambiar" }));
    await user.type(within(dialog).getByLabelText("Páginas de tu edición"), "712");
    await user.click(within(dialog).getByRole("button", { name: "Empezar a leer" }));
    expect(move).toHaveBeenCalledWith("patria", "reading", { editionPages: 712 });
  });

  it("si el catálogo no sabe las páginas, las pide directamente", async () => {
    const { user } = setup();
    const dialog = await openMenu(user, "Nada");
    await user.click(within(dialog).getByRole("button", { name: "Leyendo" }));
    expect(within(dialog).getByLabelText("Páginas de tu edición")).toBeInTheDocument();
  });

  it("al dejar un libro guarda dónde se dejó", async () => {
    const { user, move } = setup();
    const dialog = await openMenu(user, "Obabakoak");
    await user.click(within(dialog).getByRole("button", { name: "Dejados" }));
    await user.click(within(dialog).getByRole("button", { name: "%" }));
    await user.type(within(dialog).getByLabelText("Porcentaje"), "40");
    await user.click(within(dialog).getByRole("button", { name: "Dejar el libro" }));
    expect(move).toHaveBeenCalledWith("obaba", "left", { leftAtPercent: 40 });
  });

  it("mover a Leído es directo", async () => {
    const { user, move } = setup();
    const dialog = await openMenu(user, "Obabakoak");
    await user.click(within(dialog).getByRole("button", { name: "Leído" }));
    expect(move).toHaveBeenCalledWith("obaba", "read", {});
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("quita un libro de la apala tras confirmarlo", async () => {
    const { user, remove } = setup();
    const dialog = await openMenu(user, "Patria");
    await user.click(within(dialog).getByRole("button", { name: "Quitar de mi apala" }));
    expect(within(dialog).getByText("¿Quitar «Patria» de tu apala?")).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Quitar" }));

    expect(remove).toHaveBeenCalledWith("patria");
    expect(within(shelf("Quiero leer")).getByText("1 libro")).toBeInTheDocument();
  });

  it("cancelar no quita nada", async () => {
    const { user, remove } = setup();
    const dialog = await openMenu(user, "Patria");
    await user.click(within(dialog).getByRole("button", { name: "Quitar de mi apala" }));
    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    expect(remove).not.toHaveBeenCalled();
    expect(within(shelf("Quiero leer")).getByText("2 libros")).toBeInTheDocument();
  });
});
