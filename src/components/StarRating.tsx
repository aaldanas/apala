"use client";

import { useTranslations } from "next-intl";
import { formatRating } from "@/lib/books/rating";

type Props = {
  value: number | null;
  onChange: (value: number) => void;
};

const STAR = "M12 2.6l2.8 6 6.6.7-4.9 4.6 1.4 6.6L12 17.2l-5.9 3.3 1.4-6.6-4.9-4.6 6.6-.7z";

/** Estrellas con medias: cada estrella tiene dos zonas pulsables (mitad y entera). */
export function StarRating({ value, onChange }: Props) {
  const t = useTranslations("Rating");
  const current = value ?? 0;

  return (
    <div role="radiogroup" aria-label={t("label")} className="flex gap-0.5">
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, current - i)) * 100;
        return (
          <span key={i} className="relative block h-10 w-9">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="absolute inset-0 m-auto h-8 w-8">
              <path d={STAR} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" className="text-wood-light" />
            </svg>
            <span aria-hidden="true" className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${fill}%` }}>
              <svg viewBox="0 0 24 24" className="absolute top-1 left-0.5 h-8 w-8">
                <path d={STAR} fill="#d9a441" stroke="#8b5a34" strokeWidth="1.5" strokeLinejoin="round" />
              </svg>
            </span>
            {[i + 0.5, i + 1].map((step, half) => (
              <button
                key={step}
                type="button"
                role="radio"
                aria-checked={current === step}
                aria-label={t("value", { value: formatRating(step) })}
                onClick={() => onChange(step)}
                className={`absolute inset-y-0 w-1/2 cursor-pointer ${half === 0 ? "left-0" : "right-0"}`}
              />
            ))}
          </span>
        );
      })}
    </div>
  );
}
