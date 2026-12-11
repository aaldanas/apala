"use client";

import { useId, useState, useTransition } from "react";

type Props = { label: string; initial: boolean; onChange: (on: boolean) => Promise<boolean> };

/** Interruptor de ajustes, accesible como switch. */
export function Toggle({ label, initial, onChange }: Props) {
  const id = useId();
  const [on, setOn] = useState(initial);
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex items-center justify-between gap-3">
      <span id={id} className="text-[14.5px] leading-snug">
        {label}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-labelledby={id}
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setOn(!on);
            if (!(await onChange(!on))) setOn(on);
          })
        }
        className={`flex h-8 w-[52px] flex-none rounded-full p-[3px] transition-colors ${on ? "justify-end bg-moss" : "justify-start bg-[#c9bba3]"}`}
      >
        <span className="h-[26px] w-[26px] rounded-full bg-paper-light shadow-[0_1px_3px_rgba(0,0,0,.25)]" />
      </button>
    </div>
  );
}
