import { describe, expect, it, vi } from "vitest";
import { mapDoc, searchCatalog, searchUrl } from "./openlibrary";

const obabakoak = {
  key: "/works/OL1234W",
  title: "Obabakoak",
  author_name: ["Bernardo Atxaga"],
  first_publish_year: 1988,
  number_of_pages_median: 360,
  cover_i: 98765,
  isbn: ["8433920510", "9788433920515"],
};

describe("Open Library", () => {
  it("convierte un resultado al formato de Apala", () => {
    expect(mapDoc(obabakoak)).toEqual({
      externalId: "/works/OL1234W",
      title: "Obabakoak",
      authors: ["Bernardo Atxaga"],
      year: 1988,
      pages: 360,
      coverUrl: "https://covers.openlibrary.org/b/id/98765-M.jpg",
      isbn13: "9788433920515",
    });
  });

  it("tolera datos que faltan y descarta resultados sin título", () => {
    expect(mapDoc({ key: "/works/OL1W", title: "Sin datos" })).toMatchObject({
      authors: [],
      year: null,
      pages: null,
      coverUrl: null,
      isbn13: null,
    });
    expect(mapDoc({ key: "/works/OL2W" })).toBeNull();
  });

  it("pide solo los campos necesarios", () => {
    const url = new URL(searchUrl("Atxaga"));
    expect(url.searchParams.get("q")).toBe("Atxaga");
    expect(url.searchParams.get("fields")).toContain("cover_i");
  });

  it("no busca con menos de 2 letras", async () => {
    const fetcher = vi.fn();
    expect(await searchCatalog(" a ", fetcher)).toEqual([]);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("devuelve los libros encontrados", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ docs: [obabakoak, { key: "x" }] })));
    const books = await searchCatalog("obabakoak", fetcher);
    expect(books.map((b) => b.title)).toEqual(["Obabakoak"]);
  });
});
