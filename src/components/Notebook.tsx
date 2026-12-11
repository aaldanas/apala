"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import type { ReviewInput } from "@/lib/books/book-data";
import { StarRating } from "./StarRating";

type Props = {
  initial: ReviewInput;
  save: (input: ReviewInput) => Promise<"saved" | "error">;
};

/** Página de cuaderno: nota en medias estrellas, reseña sobre renglones y spoiler (RF-13 a RF-15). */
export function Notebook({ initial, save }: Props) {
  const t = useTranslations("Notebook");
  const [rating, setRating] = useState<number | null>(initial.rating);
  const [review, setReview] = useState(initial.review);
  const [spoiler, setSpoiler] = useState(initial.spoiler);
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [pending, startTransition] = useTransition();
  const label = "text-xs font-semibold uppercase tracking-[.08em] text-wood";

  function edit<T>(setter: (v: T) => void) {
    return (value: T) => {
      setter(value);
      setStatus("idle");
    };
  }

  return (
    <form
      className="flex flex-1 flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => setStatus(await save({ rating, review, spoiler })));
      }}
    >
      <div className="flex flex-col gap-2">
        <span className={label}>{t("rating")}</span>
        <div className="flex items-center gap-3">
          <StarRating value={rating} onChange={edit(setRating)} />
          {rating !== null && (
            <button type="button" onClick={() => edit(setRating)(null)} className="min-h-11 text-xs font-medium text-ink-soft underline">
              {t("clear")}
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1">
        <label htmlFor="review" className={label}>
          {t("review")}
        </label>
        <textarea
          id="review"
          rows={8}
          maxLength={5000}
          value={review}
          placeholder={t("placeholder")}
          onChange={(e) => edit(setReview)(e.target.value)}
          className="min-h-64 flex-1 resize-none bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_31px,#c9d6e0_31px,#c9d6e0_32px)] font-serif text-base leading-8 text-[#2b2a6e] placeholder:text-ink-soft/70"
        />
      </div>

      <div className="flex items-center gap-2.5">
        <input
          id="spoiler"
          type="checkbox"
          checked={spoiler}
          onChange={(e) => edit(setSpoiler)(e.target.checked)}
          className="h-5 w-5 accent-wood"
        />
        <label htmlFor="spoiler" className="text-sm">
          {t("spoiler")}
        </label>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="min-h-12 rounded-xl bg-wood text-sm font-semibold text-paper-light disabled:opacity-60"
      >
        {pending ? t("saving") : status === "saved" ? t("saved") : t("save")}
      </button>
      {status === "error" && (
        <p role="alert" className="text-sm text-brick">
          {t("error")}
        </p>
      )}
    </form>
  );
}
