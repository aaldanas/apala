"use client";

import { useTranslations } from "next-intl";
import { useId, useState, useTransition } from "react";
import { MAX_PAGES, progressPercent } from "@/lib/books/progress";
import { ProgressRing } from "./ProgressRing";

type Props = {
  initialPage: number | null;
  totalPages: number | null;
  save: (currentPage: number, totalPages: number | null) => Promise<"saved" | "error">;
};

const toInt = (value: string) => (/^\d+$/.test(value.trim()) ? Number(value.trim()) : null);

/** Tu progreso en un libro que estás leyendo: el arco con el porcentaje y la página por la que vas. */
export function ReadingProgress({ initialPage, totalPages, save }: Props) {
  const t = useTranslations("Progress");
  const pageId = useId();
  const totalId = useId();
  const [page, setPage] = useState(initialPage);
  const [total, setTotal] = useState(totalPages);
  const [pageText, setPageText] = useState(initialPage === null ? "" : String(initialPage));
  const [totalText, setTotalText] = useState("");
  const [result, setResult] = useState<"saved" | "failed" | "tooHigh" | null>(null);
  const [pending, startTransition] = useTransition();

  const askTotal = total === null;
  const newPage = toInt(pageText);
  const newTotal = askTotal ? toInt(totalText) : null;
  const limit = askTotal ? newTotal : total;
  const ready = newPage !== null && newPage <= MAX_PAGES && (!askTotal || (newTotal !== null && newTotal > 0 && newTotal <= MAX_PAGES));
  const changed = newPage !== page || askTotal;
  const percent = progressPercent(page, total);

  const submit = () => {
    if (!ready || newPage === null) return;
    if (limit !== null && newPage > limit) {
      setResult("tooHigh");
      return;
    }
    startTransition(async () => {
      const outcome = await save(newPage, askTotal ? newTotal : null);
      if (outcome === "saved") {
        setPage(newPage);
        if (askTotal) setTotal(newTotal);
        setResult("saved");
      } else {
        setResult("failed");
      }
    });
  };

  const message =
    result === "saved"
      ? t("saved")
      : result === "failed"
        ? t("failed")
        : result === "tooHigh" && limit !== null
          ? t("tooHigh", { total: limit })
          : "";

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-sand bg-paper-light px-4 py-4">
      <h2 className="text-xs font-semibold uppercase tracking-[.08em] text-wood">{t("title")}</h2>
      <div className="flex items-center gap-5">
        {percent !== null ? (
          <ProgressRing percent={percent} label={t("ringLabel", { percent })} text={t("percent", { percent })} />
        ) : (
          <ProgressRing percent={0} label={t("noPercent")} text="–" />
        )}
        <p className="font-serif text-[15px] leading-relaxed">
          {page !== null && total !== null
            ? t("pageOf", { page, total })
            : askTotal
              ? t("needTotal")
              : t("notStarted")}
        </p>
      </div>
      <form
        noValidate
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={pageId} className="text-[13px] font-medium text-ink-soft">
              {t("pageLabel")}
            </label>
            <input
              id={pageId}
              type="number"
              inputMode="numeric"
              min={0}
              max={limit ?? MAX_PAGES}
              step={1}
              value={pageText}
              onChange={(e) => {
                setPageText(e.target.value);
                setResult(null);
              }}
              className="min-h-11 w-28 rounded-xl border border-line bg-paper px-3 text-base text-ink"
            />
          </div>
          {askTotal && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor={totalId} className="text-[13px] font-medium text-ink-soft">
                {t("totalLabel")}
              </label>
              <input
                id={totalId}
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_PAGES}
                step={1}
                value={totalText}
                onChange={(e) => {
                  setTotalText(e.target.value);
                  setResult(null);
                }}
                className="min-h-11 w-28 rounded-xl border border-line bg-paper px-3 text-base text-ink"
              />
            </div>
          )}
          <button
            type="submit"
            disabled={pending || !ready || !changed}
            className="min-h-11 rounded-full bg-wood px-5 text-sm font-semibold text-paper-light disabled:opacity-50"
          >
            {t("save")}
          </button>
        </div>
        <span role="status" className={`min-h-5 text-[13px] ${result === "saved" ? "text-moss" : "text-brick"}`}>
          {message}
        </span>
      </form>
    </section>
  );
}
