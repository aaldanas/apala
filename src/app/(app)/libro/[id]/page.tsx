import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { addFromCatalog, saveMyProgress } from "@/app/actions/books";
import { BookCover } from "@/components/BookCover";
import { ReadingProgress } from "@/components/ReadingProgress";
import { SpoilerText } from "@/components/SpoilerText";
import { Stars } from "@/components/Stars";
import { getViewer } from "@/lib/auth/viewer";
import { getBookDetail } from "@/lib/books/book-data";
import { formatRating } from "@/lib/books/rating";
import { isUuid } from "@/lib/auth/invite";
import { createClient } from "@/lib/supabase/server";

export default async function BookPage(props: PageProps<"/libro/[id]">) {
  const { id } = await props.params;
  const viewer = await getViewer();
  if (viewer.state !== "member") return null;
  const t = await getTranslations();
  const book = isUuid(id) ? await getBookDetail(await createClient(), id, viewer.userId) : null;
  const label = "text-xs font-semibold uppercase tracking-[.08em] text-wood";

  const back = (
    <Link href="/apala" className="flex min-h-11 items-center gap-1.5 text-sm font-medium text-wood">
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M15 5l-7 7 7 7" />
      </svg>
      {t("Book.back")}
    </Link>
  );

  if (!book) {
    return (
      <main className="flex flex-col gap-4 px-5 pt-4">
        {back}
        <p className="font-serif text-lg">{t("Book.notFound")}</p>
      </main>
    );
  }

  return (
    <main className="flex flex-1 flex-col gap-6 px-5 pt-4 pb-6">
      {back}
      <div className="flex items-end gap-4">
        <BookCover seed={book.id} title={book.title} authors={book.authors} coverUrl={book.coverUrl} size="lg" />
        <div className="flex flex-col gap-1.5 pb-1">
          <h1 className="font-display text-[28px] font-semibold leading-tight">{book.title}</h1>
          <span className="text-sm">{book.authors.join(", ")}</span>
          <span className="text-[13px] text-ink-soft">
            {[book.year, book.pages ? t("Book.pages", { pages: book.pages }) : null].filter(Boolean).join(" · ")}
          </span>
        </div>
      </div>

      {book.mine ? (
        <>
          <div className="flex flex-col gap-2">
            <span className={label}>{t("Shelves.inYourShelf")}</span>
            <span className="self-start rounded-full bg-wood px-3 py-1.5 text-sm font-semibold text-paper-light">
              {t(`Shelves.${book.mine.status}`)}
            </span>
          </div>
          {book.mine.status === "reading" && (
            <ReadingProgress
              initialPage={book.mine.currentPage}
              totalPages={book.pages}
              save={saveMyProgress.bind(null, book.mine.id, book.id)}
            />
          )}
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-sand bg-paper-light px-4 py-3.5">
            <div className="flex flex-col gap-1.5">
              <span className={label}>{t("Book.yourRating")}</span>
              {book.mine.rating ? (
                <Stars value={book.mine.rating} label={t("Rating.value", { value: formatRating(book.mine.rating) })} />
              ) : (
                <span className="text-sm text-ink-soft">{t("Book.noRating")}</span>
              )}
            </div>
            <Link
              href={`/libro/${book.id}/cuaderno`}
              className="flex min-h-11 items-center rounded-xl bg-wood px-3.5 text-[13px] font-semibold text-paper-light"
            >
              {t("Book.openNotebook")}
            </Link>
          </div>
        </>
      ) : (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-sand bg-paper-light px-4 py-3.5">
          <span className="text-sm">{t("Book.notInShelf")}</span>
          <form action={addFromCatalog.bind(null, book.id)}>
            <button type="submit" className="min-h-11 rounded-xl bg-wood px-3.5 text-[13px] font-semibold text-paper-light">
              {t("Book.add")}
            </button>
          </form>
        </div>
      )}

      <section className="flex flex-col gap-3">
        <h2 className={label}>{t("Book.friendsTitle")}</h2>
        {book.friends.length === 0 && <p className="text-sm text-ink-soft">{t("Book.nobody")}</p>}
        {book.friends.map((f) => (
          <div key={f.userId} className="flex items-start gap-3">
            <div aria-hidden="true" className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-moss text-sm font-semibold text-paper-light">
              {f.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <span className="text-sm">
                <strong className="font-semibold">{f.name}</strong> · {t(`Shelves.${f.status}`)}{" "}
                {f.rating && <Stars value={f.rating} label={t("Rating.value", { value: formatRating(f.rating) })} />}
              </span>
              {f.review &&
                (f.spoiler ? (
                  <SpoilerText text={f.review} hiddenLabel={t("Book.spoiler")} />
                ) : (
                  <p className="font-serif text-[15px] italic leading-relaxed">{f.review}</p>
                ))}
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}
