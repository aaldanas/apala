"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import type { ManualState } from "@/app/actions/books";

type Props = { action: (prev: ManualState, form: FormData) => Promise<ManualState>; initialTitle?: string };

/** Formulario para añadir a mano un libro que no está en el catálogo (RF-06). */
export function ManualBookForm({ action, initialTitle = "" }: Props) {
  const t = useTranslations("Manual");
  const [state, formAction, pending] = useActionState(action, null);
  const errors = state && "errors" in state ? state.errors : {};
  const label = "text-xs font-semibold uppercase tracking-[.08em] text-wood";
  const input = "min-h-12 rounded-xl border-[1.5px] border-[#d7c9af] bg-paper-light px-4 text-base aria-[invalid=true]:border-brick";

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="title" className={label}>
          {t("title")}
        </label>
        <input id="title" name="title" required maxLength={300} defaultValue={initialTitle} aria-invalid={!!errors.title} aria-describedby={errors.title ? "title-error" : undefined} className={input} />
        {errors.title && (
          <p id="title-error" className="text-sm text-brick">
            {t("titleError")}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="authors" className={label}>
          {t("authors")}
        </label>
        <input id="authors" name="authors" aria-describedby="authors-hint" className={input} />
        <p id="authors-hint" className="text-xs text-ink-soft">
          {t("authorsHint")}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="year" className={label}>
            {t("year")}
          </label>
          <input id="year" name="year" inputMode="numeric" aria-invalid={!!errors.year} className={input} />
          {errors.year && <p className="text-sm text-brick">{t("numberError")}</p>}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="pages" className={label}>
            {t("pages")}
          </label>
          <input id="pages" name="pages" inputMode="numeric" aria-invalid={!!errors.pages} className={input} />
          {errors.pages && <p className="text-sm text-brick">{t("numberError")}</p>}
        </div>
      </div>
      <button type="submit" disabled={pending} className="min-h-12 rounded-xl bg-wood text-sm font-semibold text-paper-light disabled:opacity-60">
        {t("submit")}
      </button>
      {state && "failed" in state && (
        <p role="alert" className="text-sm text-brick">
          {t("failed")}
        </p>
      )}
    </form>
  );
}
