import { describe, expect, it } from "vitest";
import { moveBook, percentAt, positionFor, shelfOf, type ShelfBook } from "./shelves";

const books: ShelfBook[] = [
  { id: "cien", status: "read", position: 1 },
  { id: "patria", status: "read", position: 2 },
  { id: "nada", status: "read", position: 3 },
  { id: "obaba", status: "reading", position: 1 },
];

describe("shelfOf", () => {
  it("devuelve solo los libros de esa balda, en orden", () => {
    const shuffled = [books[2], books[3], books[0], books[1]];
    expect(shelfOf(shuffled, "read").map((b) => b.id)).toEqual(["cien", "patria", "nada"]);
  });
});

describe("positionFor", () => {
  it("coloca entre dos vecinos con el punto medio", () => {
    expect(positionFor(books, "obaba", "read", "patria")).toBe(1.5);
  });

  it("coloca al principio y al final de la balda", () => {
    expect(positionFor(books, "obaba", "read", "cien")).toBe(0);
    expect(positionFor(books, "obaba", "read", null)).toBe(4);
  });

  it("en una balda vacía empieza en 1", () => {
    expect(positionFor(books, "obaba", "left", null)).toBe(1);
  });
});

describe("moveBook", () => {
  it("reordena dentro de la misma balda", () => {
    const moved = moveBook(books, "nada", "read", "cien");
    expect(shelfOf(moved, "read").map((b) => b.id)).toEqual(["nada", "cien", "patria"]);
  });

  it("cambia de balda y no muta la lista original", () => {
    const moved = moveBook(books, "obaba", "left");
    expect(shelfOf(moved, "left").map((b) => b.id)).toEqual(["obaba"]);
    expect(shelfOf(moved, "reading")).toHaveLength(0);
    expect(books[3].status).toBe("reading");
  });
});

describe("percentAt", () => {
  it("calcula el porcentaje con las páginas de tu edición", () => {
    expect(percentAt(103, 412)).toBe(25);
    expect(percentAt(500, 412)).toBe(100);
    expect(percentAt(10, 0)).toBe(0);
  });
});
