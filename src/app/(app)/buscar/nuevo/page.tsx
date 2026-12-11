import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { addManualBook } from "@/app/actions/books";
import { ManualBookForm } from "@/components/ManualBookForm";

export default async function ManualBookPage(props: PageProps<"/buscar/nuevo">) {
  const { titulo } = await props.searchParams;
  const t = await getTranslations("Manual");

  return (
    <main className="flex flex-1 flex-col gap-5 px-5 pt-4 pb-6">
      <Link href="/buscar" className="flex min-h-11 items-center gap-1.5 text-sm font-medium text-wood">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 5l-7 7 7 7" />
        </svg>
        {t("back")}
      </Link>
      <div className="flex flex-col gap-1.5">
        <h1 className="font-display text-3xl font-semibold">{t("heading")}</h1>
        <p className="text-sm leading-relaxed text-ink-soft">{t("intro")}</p>
      </div>
      <ManualBookForm action={addManualBook} initialTitle={typeof titulo === "string" ? titulo : ""} />
    </main>
  );
}
