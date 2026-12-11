"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";

type Props = { personId: string; name: string; initial: boolean; follow: (id: string, on: boolean) => Promise<boolean>; wide?: boolean };

/** Seguir o dejar de seguir al instante, sin solicitud (RF-16). */
export function FollowButton({ personId, name, initial, follow, wide }: Props) {
  const t = useTranslations("People");
  const [on, setOn] = useState(initial);
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? t("unfollowAria", { name }) : t("followAria", { name })}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          setOn(!on);
          if (!(await follow(personId, !on))) setOn(on);
        })
      }
      className={`min-h-9 flex-none rounded-full border-[1.5px] border-wood px-3.5 text-xs font-semibold disabled:opacity-70 ${
        on ? "text-ink" : "bg-wood text-paper-light"
      } ${wide ? "min-h-11 w-full rounded-xl text-sm" : ""}`}
    >
      {on ? t("following") : t("follow")}
    </button>
  );
}
