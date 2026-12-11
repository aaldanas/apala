import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { addBook } from "@/app/actions/books";
import { follow } from "@/app/actions/social";
import { AddBookButton } from "@/components/AddBookButton";
import { FollowButton } from "@/components/FollowButton";
import { getViewer } from "@/lib/auth/viewer";
import { searchCatalog, type CatalogBook } from "@/lib/books/openlibrary";
import { getMyShelf } from "@/lib/books/shelf-data";
import { spineStyle } from "@/lib/books/spine";
import { searchPeople } from "@/lib/social/data";
import { createClient } from "@/lib/supabase/server";

export default async function SearchPage(props: PageProps<"/buscar">) {
  const { q, tipo } = await props.searchParams;
  const query = typeof q === "string" ? q.trim() : "";
  const people = tipo === "personas";
  const t = await getTranslations("Search");
  const viewer = await getViewer();
  if (viewer.state !== "member") return null;

  if (people) {
    const found = await searchPeople(await createClient(), viewer.userId, query);
    return (
      <SearchShell query={query} people>
        {found.length === 0 && <p className="text-sm text-ink-soft">{t("noPeople")}</p>}
        <ul className="flex flex-col">
          {found.map((p) => (
            <li key={p.id} className="flex items-center gap-3 border-b border-sand py-3">
              <div aria-hidden="true" className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-moss text-base font-semibold text-paper-light">
                {p.name.slice(0, 1).toUpperCase()}
              </div>
              <Link href={`/persona/${p.id}`} className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[15px] font-semibold">{p.name}</span>
                <span className="text-[13px] text-ink-soft">{t("readCount", { count: p.readCount })}</span>
              </Link>
              <FollowButton personId={p.id} name={p.name} initial={p.following} follow={follow} />
            </li>
          ))}
        </ul>
      </SearchShell>
    );
  }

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
    <SearchShell query={query} people={false}>
      {failed && <p role="alert" className="text-sm text-brick">{t("error")}</p>}
      {query && !failed && results.length === 0 && <p className="text-sm text-ink-soft">{t("noResults", { query })}</p>}
      {query && !failed && (
        <Link
          href={`/buscar/nuevo?titulo=${encodeURIComponent(query)}`}
          className="flex min-h-11 items-center text-sm font-semibold text-wood underline"
        >
          {t("manualLink")}
        </Link>
      )}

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
    </SearchShell>
  );
}

/** Cabecera común: título, pestañas Libros / Personas y el campo de búsqueda. */
async function SearchShell({ query, people, children }: { query: string; people: boolean; children: React.ReactNode }) {
  const t = await getTranslations("Search");
  const tab = (active: boolean) =>
    `flex min-h-10 items-center justify-center rounded-lg text-[13px] font-semibold ${active ? "bg-paper-light text-ink" : "text-ink-soft"}`;
  return (
    <main className="flex flex-1 flex-col gap-4 px-5 pt-5 pb-6">
      <span className="font-display text-xl font-medium italic text-wood-light">apala</span>
      <h1 className="font-display text-3xl font-semibold">{t("title")}</h1>
      <nav aria-label={t("title")} className="grid grid-cols-2 rounded-xl bg-sand p-[3px]">
        <Link href="/buscar" aria-current={!people ? "page" : undefined} className={tab(!people)}>
          {t("books")}
        </Link>
        <Link href="/buscar?tipo=personas" aria-current={people ? "page" : undefined} className={tab(people)}>
          {t("people")}
        </Link>
      </nav>
      <form role="search" action="/buscar" className="flex gap-2">
        {people && <input type="hidden" name="tipo" value="personas" />}
        <label htmlFor="q" className="sr-only">
          {people ? t("peopleLabel") : t("label")}
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={query}
          placeholder={people ? t("peoplePlaceholder") : t("placeholder")}
          className="min-h-12 min-w-0 flex-1 rounded-xl border-[1.5px] border-[#d7c9af] bg-paper-light px-4 text-base"
        />
        <button type="submit" className="min-h-12 rounded-xl bg-wood px-4 text-sm font-semibold text-paper-light">
          {t("submit")}
        </button>
      </form>
      {children}
    </main>
  );
}
