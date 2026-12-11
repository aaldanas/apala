import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { SHELF_ORDER, shelfOf } from "@/lib/books/shelves";
import { spineStyle } from "@/lib/books/spine";
import type { ProfileBook } from "@/lib/social/data";

/** La apala de otra persona: las cuatro baldas, cada lomo lleva a la ficha del libro. */
export async function ReadOnlyShelves({ books }: { books: ProfileBook[] }) {
  const t = await getTranslations();
  return (
    <div className="flex flex-col gap-3">
      {SHELF_ORDER.map((status) => {
        const shelf = shelfOf(books, status);
        return (
          <section key={status} aria-label={t(`Shelves.${status}`)} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between px-5">
              <h3 className="text-xs font-semibold uppercase tracking-[.08em] text-wood">{t(`Shelves.${status}`)}</h3>
              <span className="text-xs font-medium text-ink-soft">{t("Shelves.count", { count: shelf.length })}</span>
            </div>
            <div className="mx-2 flex h-28 items-end gap-[3px] overflow-x-auto rounded-t-md bg-paper-shelf px-3 pt-2.5 [scrollbar-width:none]">
              {shelf.length === 0 && <span className="self-center pb-2.5 font-display text-sm italic text-ink-soft">{t("Shelf.empty")}</span>}
              {shelf.map((b) => {
                const spine = spineStyle(b.bookId, b.pages);
                return (
                  <Link
                    key={b.id}
                    href={`/libro/${b.bookId}`}
                    aria-label={`${b.title}, ${b.authors.join(", ")}`}
                    style={{ background: spine.background, color: spine.ink, width: Math.max(20, Math.round(spine.width * 0.85)), height: spine.height - 24 }}
                    className="flex flex-none items-center justify-center rounded-[3px_3px_1px_1px] py-2 shadow-[inset_-4px_0_0_rgba(0,0,0,.14),inset_2px_0_0_rgba(255,255,255,.14)]"
                  >
                    <span
                      className="max-h-full overflow-hidden text-ellipsis whitespace-nowrap font-display text-[10.5px] font-semibold"
                      style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
                    >
                      {b.title}
                    </span>
                  </Link>
                );
              })}
            </div>
            <div aria-hidden="true" className="mx-1 -mt-1.5 h-2.5 rounded-sm bg-gradient-to-b from-[#a0704a] to-[#7a4f2d] shadow-[0_6px_9px_-5px_rgba(60,35,15,.5)]" />
          </section>
        );
      })}
    </div>
  );
}
