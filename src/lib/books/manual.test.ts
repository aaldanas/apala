import { describe, expect, it } from "vitest";
import { parseManualBook } from "./manual";

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};

describe("añadir a mano", () => {
  it("acepta título, varios autores, año y páginas", () => {
    expect(parseManualBook(form({ title: "  Bihotz  bi ", authors: "Bernardo Atxaga,  Mariasun Landa ,", year: "1995", pages: "120" }))).toEqual({
      book: { title: "Bihotz bi", authors: ["Bernardo Atxaga", "Mariasun Landa"], year: 1995, pages: 120 },
    });
  });

  it("solo el título es obligatorio", () => {
    expect(parseManualBook(form({ title: "Fanzine del club" }))).toEqual({
      book: { title: "Fanzine del club", authors: [], year: null, pages: null },
    });
  });

  it("marca los campos que no valen", () => {
    expect(parseManualBook(form({ title: " ", year: "dos mil", pages: "0" }))).toEqual({
      errors: { title: true, year: true, pages: true },
    });
  });
});
