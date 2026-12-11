import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

export const metadata: Metadata = { title: "Apala · Política de privacidad" };

const SECTIONS = ["data", "use", "who", "where", "rights"] as const;

export default async function PrivacyPage() {
  const t = await getTranslations("Privacy");

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-6 py-8">
      <div className="flex items-center justify-between">
        <Link href="/" className="font-display text-xl font-medium italic text-wood-light">
          apala
        </Link>
        <LanguageSwitcher />
      </div>
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-3xl font-semibold">{t("title")}</h1>
        <p className="text-sm text-ink-soft">{t("updated")}</p>
      </header>
      <p className="font-serif text-lg leading-relaxed">{t("intro")}</p>
      {SECTIONS.map((key) => (
        <section key={key} className="flex flex-col gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-[.08em] text-wood">{t(`${key}Title`)}</h2>
          <p className="font-serif text-base leading-relaxed">{t(key)}</p>
        </section>
      ))}
      <p className="text-sm">
        <a href="https://github.com/aaldanas/apala" className="font-semibold text-wood underline">
          {t("contact")}
        </a>
      </p>
    </main>
  );
}
