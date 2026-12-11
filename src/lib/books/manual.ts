export type ManualBook = { title: string; authors: string[]; year: number | null; pages: number | null };

export type ManualErrors = Partial<Record<"title" | "year" | "pages", true>>;

/** Valida el formulario de «añadir a mano» (RF-06). Varios autores se separan por comas. */
export function parseManualBook(form: FormData): { book: ManualBook } | { errors: ManualErrors } {
  const text = (name: string) => String(form.get(name) ?? "").trim();
  const errors: ManualErrors = {};

  const title = text("title").replace(/\s+/g, " ");
  if (!title || title.length > 300) errors.title = true;

  const authors = text("authors")
    .split(",")
    .map((a) => a.trim().replace(/\s+/g, " "))
    .filter(Boolean)
    .slice(0, 5);

  const yearText = text("year");
  const year = yearText ? Number(yearText) : null;
  if (year !== null && (!Number.isInteger(year) || year < -3000 || year > new Date().getFullYear() + 1)) errors.year = true;

  const pagesText = text("pages");
  const pages = pagesText ? Number(pagesText) : null;
  if (pages !== null && (!Number.isInteger(pages) || pages < 1 || pages > 20000)) errors.pages = true;

  return Object.keys(errors).length ? { errors } : { book: { title, authors, year, pages } };
}
