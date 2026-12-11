import { getTranslations } from "next-intl/server";
import { addBook } from "@/app/actions/books";
import { AddBookButton } from "@/components/AddBookButton";
import { getViewer } from "@/lib/auth/viewer";
import { searchCatalog, type CatalogBook } from "@/lib/books/openlibrary";
import { getMyShelf } from "@/lib/books/shelf-data";
import { spineStyle } from "@/lib/books/spine";
import { createClient } from "@/lib/supabase/server";

export default async function SearchPage(props: PageProps<"/buscar">) {
  const { q } = await props.searchParams;
  const query = typeof q === "string" ? q.trim() : "";
  const t = await getTranslations("Search");
  const viewer = await getViewer();
  if (viewer.state !== "member") return null;

  let results: CatalogBook[] = [];
  let failed = false;
  if (query) {
    try {
      results = await searchCatalog(query);
    } catch {
      failed = true;
    }
  }
  const mine = new Set(
    results.length ? (await getMyShelf(await createClient(), viewer.userId)).map((b) => b.externalId) : [],
  );

  return (
    <main className="flex flex-1 flex-col gap-4 px-5 pt-5 pb-6">
      <span className="font-display text-xl font-medium italic text-wood-light">apala</span>
      <h1 className="font-display text-3xl font-semibold">{t("title")}</h1>
      <form role="search" action="/buscar" className="flex gap-2">
        <label htmlFor="q" className="sr-only">
          {t("label")}
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={query}
          placeholder={t("placeholder")}
          className="min-h-12 flex-1 rounded-xl border-[1.5px] border-[#d7c9af] bg-paper-light px-4 text-base"
        />
        <button type="submit" className="min-h-12 rounded-xl bg-wood px-4 text-sm font-semibold text-paper-light">
          {t("submit")}
        </button>
      </form>

      {failed && <p role="alert" className="text-sm text-brick">{t("error")}</p>}
      {query && !failed && results.length === 0 && <p className="text-sm text-ink-soft">{t("noResults", { query })}</p>}

      <ul className="flex flex-col">
        {results.map((book) => {
          const spine = spineStyle(book.externalId);
          return (
            <li key={book.externalId} className="flex items-center gap-3 border-b border-sand py-3">
              {book.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- portadas externas de Open Library
                <img src={book.coverUrl} alt="" loading="lazy" className="h-16 w-11 flex-none rounded-[2px_4px_4px_2px] bg-sand object-cover" />
              ) : (
                <div aria-hidden="true" className="h-16 w-11 flex-none rounded-[2px_4px_4px_2px]" style={{ background: spine.background }} />
              )}
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="font-display text-base font-semibold leading-tight">{book.title}</span>
                <span className="truncate text-[13px] text-ink-soft">
                  {[book.authors.join(", "), book.year].filter(Boolean).join(" · ")}
                </span>
              </div>
              <AddBookButton book={book} inShelf={mine.has(book.externalId)} add={addBook} />
            </li>
          );
        })}
      </ul>
    </main>
  );
}
