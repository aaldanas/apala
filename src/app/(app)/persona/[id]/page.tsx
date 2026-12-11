import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { follow } from "@/app/actions/social";
import { FollowButton } from "@/components/FollowButton";
import { ReadOnlyShelves } from "@/components/ReadOnlyShelves";
import { isUuid } from "@/lib/auth/invite";
import { getViewer } from "@/lib/auth/viewer";
import { getPersonProfile } from "@/lib/social/data";
import { createClient } from "@/lib/supabase/server";

export default async function PersonPage(props: PageProps<"/persona/[id]">) {
  const { id } = await props.params;
  const viewer = await getViewer();
  if (viewer.state !== "member") return null;
  if (id === viewer.userId) redirect("/perfil");
  const t = await getTranslations("People");
  const person = isUuid(id) ? await getPersonProfile(await createClient(), viewer.userId, id) : null;

  const back = (
    <Link href="/buscar?tipo=personas" className="flex min-h-11 items-center gap-1.5 px-5 text-sm font-medium text-wood">
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M15 5l-7 7 7 7" />
      </svg>
      {t("back")}
    </Link>
  );

  if (!person) {
    return (
      <main className="flex flex-col gap-4 pt-4">
        {back}
        <p className="px-5 font-serif text-lg">{t("notFound")}</p>
      </main>
    );
  }

  const read = person.books.filter((b) => b.status === "read").length;
  return (
    <main className="flex flex-1 flex-col gap-4 pt-4 pb-6">
      {back}
      <div className="flex items-center gap-3.5 px-5">
        <div aria-hidden="true" className="flex h-16 w-16 flex-none items-center justify-center rounded-full bg-moss font-display text-2xl font-semibold text-paper-light">
          {person.name.slice(0, 1).toUpperCase()}
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="font-display text-2xl font-semibold leading-tight">{person.name}</h1>
          <span className="text-[13px] text-ink-soft">
            {t("counts", { read, following: person.followingCount, followers: person.followers })}
          </span>
        </div>
      </div>
      <div className="px-5">
        <FollowButton personId={person.id} name={person.name} initial={person.following} follow={follow} wide />
      </div>
      <h2 className="mt-1.5 px-5 font-display text-xl font-semibold">{t("shelfOf", { name: person.name })}</h2>
      <ReadOnlyShelves books={person.books} />
    </main>
  );
}
