/** Un libro encontrado en el catálogo, antes de guardarlo en Apala. */
export type CatalogBook = {
  externalId: string;
  title: string;
  authors: string[];
  year: number | null;
  pages: number | null;
  coverUrl: string | null;
  isbn13: string | null;
};

type OpenLibraryDoc = {
  key?: string;
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  number_of_pages_median?: number;
  cover_i?: number;
  isbn?: string[];
};

const FIELDS = "key,title,author_name,first_publish_year,number_of_pages_median,cover_i,isbn";

export function searchUrl(query: string, limit = 20): string {
  const params = new URLSearchParams({ q: query, fields: FIELDS, limit: String(limit) });
  return `https://openlibrary.org/search.json?${params}`;
}

export function coverUrl(coverId: number, size: "S" | "M" | "L" = "M"): string {
  return `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg`;
}

/** Convierte un resultado de Open Library al formato de Apala; descarta los que no tienen clave o título. */
export function mapDoc(doc: OpenLibraryDoc): CatalogBook | null {
  if (!doc.key || !doc.title) return null;
  return {
    externalId: doc.key,
    title: doc.title,
    authors: doc.author_name?.slice(0, 3) ?? [],
    year: doc.first_publish_year ?? null,
    pages: doc.number_of_pages_median && doc.number_of_pages_median > 0 ? doc.number_of_pages_median : null,
    coverUrl: doc.cover_i ? coverUrl(doc.cover_i) : null,
    isbn13: doc.isbn?.find((code) => /^97[89]\d{10}$/.test(code)) ?? null,
  };
}

/** Busca libros por título, autor o ISBN (RF-04). */
export async function searchCatalog(query: string, fetcher: typeof fetch = fetch): Promise<CatalogBook[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const response = await fetcher(searchUrl(q), {
    headers: { "User-Agent": "Apala (https://github.com/aaldanas/apala)" },
    next: { revalidate: 60 * 60 },
  } as RequestInit);
  if (!response.ok) throw new Error(`Open Library respondió ${response.status}`);
  const data = (await response.json()) as { docs?: OpenLibraryDoc[] };
  return (data.docs ?? []).map(mapDoc).filter((b): b is CatalogBook => b !== null);
}
