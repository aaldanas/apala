import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { moveBookTo, removeBook, reorderBook } from "@/app/actions/books";
import { Shelves } from "@/components/Shelves";
import { getViewer } from "@/lib/auth/viewer";
import { getMyShelf } from "@/lib/books/shelf-data";
import { createClient } from "@/lib/supabase/server";

export default async function ShelfPage() {
  const viewer = await getViewer();
  if (viewer.state !== "member") return null;
  const t = await getTranslations();
  const items = await getMyShelf(await createClient(), viewer.userId);

  return (
    <main className="flex flex-1 flex-col gap-4 pb-6">
      <header className="flex flex-col gap-1.5 px-5 pt-5">
        <span className="font-display text-xl font-medium italic text-wood-light">apala</span>
        <h1 className="font-display text-3xl font-semibold">{t("Shelves.title")}</h1>
      </header>
      {items.length === 0 ? (
        <div className="flex flex-col gap-4 px-5">
          <p className="font-serif text-lg leading-relaxed">{t("Shelf.emptyAll")}</p>
          <Link href="/buscar" className="flex min-h-12 items-center justify-center rounded-xl bg-wood text-sm font-semibold text-paper-light">
            {t("Shelf.goSearch")}
          </Link>
        </div>
      ) : (
        <Shelves items={items} move={moveBookTo} reorder={reorderBook} remove={removeBook} />
      )}
    </main>
  );
}
