import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createInvite, signOut } from "@/app/actions/auth";
import { InviteCard } from "@/components/InviteCard";
import { Screen } from "@/components/Screen";
import { ShelfIllustration } from "@/components/Shelf";
import { getViewer } from "@/lib/auth/viewer";

export default async function Home() {
  const viewer = await getViewer();
  if (viewer.state === "no-profile") redirect("/bienvenida");
  const t = await getTranslations();

  if (viewer.state === "anonymous") {
    return (
      <Screen>
        <ShelfIllustration />
        <div className="flex flex-col items-center gap-4 text-center">
          <h1 className="font-display text-6xl font-medium italic">{t("App.name")}</h1>
          <p className="font-serif text-lg leading-relaxed">{t("App.tagline")}</p>
        </div>
        <Link
          href="/entrar"
          className="flex min-h-13 items-center justify-center rounded-xl bg-wood text-[15px] font-semibold text-paper-light"
        >
          {t("Home.login")}
        </Link>
      </Screen>
    );
  }

  return (
    <Screen>
      <h1 className="font-display text-3xl font-semibold">{t("Home.hello", { name: viewer.displayName })}</h1>
      <p className="font-serif text-lg leading-relaxed">{t("Home.comingSoon")}</p>
      <InviteCard createInvite={createInvite} />
      <form action={signOut}>
        <button type="submit" className="min-h-11 text-sm font-medium text-brick">
          {t("Auth.logout")}
        </button>
      </form>
    </Screen>
  );
}
