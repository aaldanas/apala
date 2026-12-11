import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { CatalogBook } from "@/lib/books/openlibrary";
import { renderWithIntl } from "@/test/intl";
import { AddBookButton } from "./AddBookButton";

const book: CatalogBook = {
  externalId: "/works/OL1W",
  title: "Obabakoak",
  authors: ["Bernardo Atxaga"],
  year: 1988,
  pages: 360,
  coverUrl: null,
  isbn13: null,
};

describe("AddBookButton", () => {
  it("añade a Quiero leer con un toque", async () => {
    const add = vi.fn().mockResolvedValue("added");
    renderWithIntl(<AddBookButton book={book} inShelf={false} add={add} />);
    await userEvent.click(screen.getByRole("button", { name: "Añadir Obabakoak a Quiero leer" }));
    expect(add).toHaveBeenCalledWith(book);
    expect(await screen.findByText("En tu apala")).toBeInTheDocument();
  });

  it("si ya está en tu apala lo indica", () => {
    renderWithIntl(<AddBookButton book={book} inShelf add={vi.fn()} />);
    expect(screen.getByText("En tu apala")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("avisa si falla", async () => {
    renderWithIntl(<AddBookButton book={book} inShelf={false} add={vi.fn().mockResolvedValue("error")} />);
    await userEvent.click(screen.getByRole("button"));
    expect(await screen.findByText("No se ha podido añadir")).toBeInTheDocument();
  });
});
