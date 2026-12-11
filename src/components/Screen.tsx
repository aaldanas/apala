import type { ReactNode } from "react";
import { LanguageSwitcher } from "./LanguageSwitcher";

/** Marco común de las pantallas de entrada: logotipo, selector de idioma y contenido centrado. */
export function Screen({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-6 py-5">
      <div className="flex items-center justify-between">
        <span className="font-display text-xl font-medium italic text-wood-light">apala</span>
        <LanguageSwitcher />
      </div>
      <div className="flex flex-1 flex-col justify-center gap-6 py-8">{children}</div>
    </main>
  );
}
