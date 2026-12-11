import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { saveMyReview } from "@/app/actions/books";
import { BookCover } from "@/components/BookCover";
import { Notebook } from "@/components/Notebook";
import { isUuid } from "@/lib/auth/invite";
import { getViewer } from "@/lib/auth/viewer";
import { getBookDetail } from "@/lib/books/book-data";
import { createClient } from "@/lib/supabase/server";

export default async function NotebookPage(props: PageProps<"/libro/[id]/cuaderno">) {
  const { id } = await props.params;
  const viewer = await getViewer();
  if (viewer.state !== "member") return null;
  const book = isUuid(id) ? await getBookDetail(await createClient(), id, viewer.userId) : null;
  if (!book?.mine) notFound();

  const t = await getTranslations("Notebook");
  const format = await getFormatter();
  const day = (iso: string) => format.dateTime(new Date(`${iso}T12:00:00`), { day: "numeric", month: "long", year: "numeric" });
  const mine = book.mine;
  const when =
    mine.status === "left"
      ? t("left")
      : mine.finishedOn
        ? t("finished", { date: day(mine.finishedOn) })
        : mine.startedOn
          ? t("started", { date: day(mine.startedOn) })
          : null;

  return (
    <main className="flex flex-1 flex-col bg-[#e9dfcc] px-3.5 pt-3 pb-4">
      <Link href={`/libro/${book.id}`} className="flex min-h-11 items-center gap-1.5 px-1.5 text-sm font-medium text-wood">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 5l-7 7 7 7" />
        </svg>
        {book.title}
      </Link>
      <div className="relative flex flex-1 flex-col overflow-hidden rounded-[4px_14px_14px_4px] bg-[#fbf7ec] shadow-[0_1px_0_#d7c9af,0_14px_30px_-14px_rgba(60,35,15,.45)]">
        <div aria-hidden="true" className="absolute inset-y-0 left-0 flex w-[22px] flex-col items-center justify-around bg-[#e4d7bf]">
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i} className="h-2.5 w-2.5 rounded-full bg-[#e9dfcc] shadow-[inset_0_1px_2px_rgba(0,0,0,.3)]" />
          ))}
        </div>
        <div aria-hidden="true" className="absolute inset-y-0 left-[58px] w-[1.5px] bg-[#d9897a]" />
        <div className="relative flex flex-1 flex-col gap-5 py-5 pr-5 pl-[72px]">
          <div className="flex items-start gap-3.5">
            <BookCover seed={book.id} title={book.title} authors={book.authors} coverUrl={book.coverUrl} size="sm" />
            <div className="flex flex-col gap-1">
              <h1 className="font-display text-2xl font-semibold leading-tight">{book.title}</h1>
              <span className="text-[13px] text-ink-soft">{book.authors.join(", ")}</span>
              {when && <span className="font-display text-[15px] italic text-wood">{when}</span>}
            </div>
          </div>
          <Notebook
            initial={{ rating: mine.rating, review: mine.review ?? "", spoiler: mine.spoiler }}
            save={saveMyReview.bind(null, mine.id, book.id)}
          />
        </div>
      </div>
    </main>
  );
}
