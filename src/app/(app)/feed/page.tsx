import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { comment, react, uncomment } from "@/app/actions/social";
import { FeedCard } from "@/components/FeedCard";
import { getViewer } from "@/lib/auth/viewer";
import { getFeed } from "@/lib/social/data";
import { createClient } from "@/lib/supabase/server";

export default async function FeedPage() {
  const viewer = await getViewer();
  if (viewer.state !== "member") return null;
  const t = await getTranslations("Feed");
  const items = await getFeed(await createClient(), viewer.userId);

  return (
    <main className="flex flex-1 flex-col gap-3 px-3.5 pt-5 pb-6">
      <header className="flex flex-col gap-1.5 px-1.5">
        <span className="font-display text-xl font-medium italic text-wood-light">apala</span>
        <h1 className="font-display text-3xl font-semibold">{t("title")}</h1>
      </header>
      {items.length === 0 ? (
        <div className="flex flex-col gap-4 px-1.5">
          <p className="font-serif text-lg leading-relaxed">{t("empty")}</p>
          <Link href="/buscar?tipo=personas" className="flex min-h-12 items-center justify-center rounded-xl bg-wood text-sm font-semibold text-paper-light">
            {t("findPeople")}
          </Link>
        </div>
      ) : (
        items.map((item) => (
          <FeedCard key={item.id} item={item} me={viewer.userId} react={react} comment={comment} uncomment={uncomment} />
        ))
      )}
    </main>
  );
}
