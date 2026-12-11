"use client";

import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { locales, type Locale } from "@/i18n/config";
import { setLocale } from "@/i18n/actions";

type Props = {
  /** Se puede inyectar en las pruebas; por defecto guarda el idioma en la cookie. */
  onChange?: (locale: Locale) => Promise<void> | void;
};

export function LanguageSwitcher({ onChange = setLocale }: Props) {
  const t = useTranslations("Language");
  const current = useLocale();
  const [pending, startTransition] = useTransition();

  return (
    <div role="group" aria-label={t("label")} className="flex rounded-full bg-sand p-[3px]">
      {locales.map((locale) => {
        const active = locale === current;
        return (
          <button
            key={locale}
            type="button"
            aria-pressed={active}
            aria-label={t(locale)}
            disabled={pending}
            onClick={() => startTransition(() => onChange(locale))}
            className={`min-h-8 rounded-full px-3 text-xs font-semibold uppercase ${
              active ? "bg-paper-light text-ink" : "text-ink-soft"
            }`}
          >
            {locale}
          </button>
        );
      })}
    </div>
  );
}
