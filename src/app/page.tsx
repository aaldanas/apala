import { useTranslations } from "next-intl";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

export default function Home() {
  const t = useTranslations();

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-6 py-5">
      <div className="flex justify-end">
        <LanguageSwitcher />
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
        <div aria-hidden="true" className="w-64">
          <div className="flex h-28 items-end justify-center gap-1">
            <span className="h-24 w-6 rounded-t-sm bg-moss" />
            <span className="h-28 w-8 rounded-t-sm bg-[#c9a227]" />
            <span className="h-[88px] w-5 rounded-t-sm bg-brick" />
            <span className="h-[100px] w-7 rounded-t-sm bg-[#e4dccb]" />
            <span className="h-[104px] w-7 rounded-t-sm bg-[#1f3a5f]" />
            <span className="ml-5 h-24 w-7 origin-bottom-right -rotate-[14deg] rounded-t-sm bg-[#b5562f]" />
          </div>
          <div className="h-3 rounded-sm bg-gradient-to-b from-[#a0704a] to-[#7a4f2d] shadow-[0_8px_12px_-6px_rgba(60,35,15,.5)]" />
        </div>
        <h1 className="font-display text-6xl font-medium italic">{t("App.name")}</h1>
        <p className="font-serif text-lg leading-relaxed">{t("App.tagline")}</p>
        <p className="max-w-xs text-sm text-ink-soft">{t("Home.underConstruction")}</p>
      </div>
    </main>
  );
}
