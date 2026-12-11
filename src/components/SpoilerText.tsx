"use client";

import { useState } from "react";

/** Reseña con spoilers: oculta hasta que se toca (RF-15). */
export function SpoilerText({ text, hiddenLabel }: { text: string; hiddenLabel: string }) {
  const [shown, setShown] = useState(false);
  if (shown) return <p className="font-serif text-[15px] italic leading-relaxed">{text}</p>;
  return (
    <button
      type="button"
      onClick={() => setShown(true)}
      className="min-h-11 rounded-lg bg-sand px-3 text-left text-sm font-medium text-ink"
    >
      {hiddenLabel}
    </button>
  );
}
