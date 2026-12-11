"use client";

import { useTranslations } from "next-intl";
import { useId, useState, useTransition } from "react";
import { BIO_MAX } from "@/lib/profile/profile";

type Props = { initial: string | null; setBio: (text: string) => Promise<boolean> };

/** Descripción breve del perfil, de hasta 160 caracteres. */
export function BioForm({ initial, setBio }: Props) {
  const t = useTranslations("Profile");
  const id = useId();
  const [text, setText] = useState(initial ?? "");
  const [saved, setSaved] = useState(initial ?? "");
  const [result, setResult] = useState<"saved" | "failed" | null>(null);
  const [pending, startTransition] = useTransition();

  const save = () =>
    startTransition(async () => {
      const ok = await setBio(text);
      setResult(ok ? "saved" : "failed");
      if (ok) setSaved(text.trim());
    });

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <label htmlFor={id} className="text-xs font-semibold uppercase tracking-[.08em] text-wood">
        {t("bio")}
      </label>
      <textarea
        id={id}
        value={text}
        maxLength={BIO_MAX}
        rows={3}
        placeholder={t("bioPlaceholder")}
        onChange={(e) => {
          setText(e.target.value);
          setResult(null);
        }}
        className="resize-none rounded-xl border border-line bg-paper-light px-3.5 py-2.5 font-serif text-[15px] leading-relaxed text-ink placeholder:text-ink-soft"
      />
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-ink-soft">{t("bioCount", { count: text.length, max: BIO_MAX })}</span>
        <div className="flex items-center gap-3">
          <span role="status" className={`text-[13px] ${result === "failed" ? "text-brick" : "text-moss"}`}>
            {result === "saved" ? t("saved") : result === "failed" ? t("saveFailed") : ""}
          </span>
          <button
            type="submit"
            disabled={pending || text.trim() === saved.trim()}
            className="min-h-11 rounded-full bg-wood px-5 text-sm font-semibold text-paper-light disabled:opacity-50"
          >
            {t("save")}
          </button>
        </div>
      </div>
    </form>
  );
}
