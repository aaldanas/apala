import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Screen } from "@/components/Screen";
import { ShelfIllustration } from "@/components/Shelf";
import { getViewer } from "@/lib/auth/viewer";

export default async function Home() {
  const viewer = await getViewer();
  if (viewer.state === "no-profile") redirect("/bienvenida");
  if (viewer.state === "member") redirect("/apala");
  const t = await getTranslations();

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
