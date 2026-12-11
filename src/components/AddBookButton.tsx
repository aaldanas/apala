"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import type { CatalogBook } from "@/lib/books/openlibrary";

type Props = {
  book: CatalogBook;
  inShelf: boolean;
  add: (book: CatalogBook) => Promise<"added" | "exists" | "error">;
};

/** Botón de un toque para añadir un resultado a «Quiero leer» (RNF-01). */
export function AddBookButton({ book, inShelf, add }: Props) {
  const t = useTranslations("Search");
  const [state, setState] = useState<"idle" | "added" | "error">(inShelf ? "added" : "idle");
  const [pending, startTransition] = useTransition();

  if (state === "added") {
    return (
      <span className="flex min-h-9 flex-none items-center rounded-full bg-wood px-3 text-xs font-semibold text-paper-light">
        {t("added")}
      </span>
    );
  }

  return (
    <button
      type="button"
      disabled={pending}
      aria-label={t("addAria", { title: book.title })}
      onClick={() =>
        startTransition(async () => {
          const result = await add(book);
          setState(result === "error" ? "error" : "added");
        })
      }
      className="min-h-9 flex-none rounded-full border-[1.5px] border-wood px-3 text-xs font-semibold text-ink disabled:opacity-60"
    >
      {state === "error" ? t("addError") : t("add")}
    </button>
  );
}
