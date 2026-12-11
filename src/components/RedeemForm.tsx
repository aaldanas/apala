"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import type { RedeemState } from "@/app/actions/auth";

type Props = {
  redeem: (prev: RedeemState, formData: FormData) => Promise<RedeemState>;
};

/** Último paso del invitado: elegir su nombre y entrar (canjea la invitación). */
export function RedeemForm({ redeem }: Props) {
  const t = useTranslations("Invite");
  const [state, action, pending] = useActionState(redeem, null);

  return (
    <form action={action} className="flex flex-col gap-3">
      <label htmlFor="name" className="text-xs font-semibold uppercase tracking-[.08em] text-wood">
        {t("nameLabel")}
      </label>
      <input
        id="name"
        name="name"
        required
        maxLength={60}
        autoComplete="given-name"
        placeholder={t("namePlaceholder")}
        className="min-h-13 rounded-xl border-[1.5px] border-[#d7c9af] bg-paper-light px-4 text-base"
      />
      <button
        type="submit"
        disabled={pending}
        className="min-h-13 rounded-xl bg-wood text-[15px] font-semibold text-paper-light disabled:opacity-60"
      >
        {t("join")}
      </button>
      {state?.error === "redeem" && (
        <p role="alert" className="text-sm text-brick">
          {t("redeemError")}
        </p>
      )}
    </form>
  );
}
