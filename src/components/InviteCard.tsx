"use client";

import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";
import type { CreateInviteState } from "@/app/actions/auth";

type Props = {
  createInvite: () => Promise<CreateInviteState>;
};

/** Crear un enlace de invitación y copiarlo (RF-02). */
export function InviteCard({ createInvite }: Props) {
  const t = useTranslations("Invite");
  const [state, action, pending] = useActionState(createInvite, null);
  const [copied, setCopied] = useState(false);

  async function copy(url: string) {
    await navigator.clipboard.writeText(url);
    setCopied(true);
  }

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-sand bg-paper-light p-4">
      <h2 className="font-display text-lg font-semibold">{t("create")}</h2>
      <p className="text-sm leading-relaxed text-ink-soft">{t("createHint")}</p>
      {state && "url" in state ? (
        <>
          <output className="break-all rounded-lg bg-paper px-3 py-2 text-sm">{state.url}</output>
          <button
            type="button"
            onClick={() => copy(state.url)}
            className="min-h-11 rounded-xl bg-wood text-sm font-semibold text-paper-light"
          >
            {copied ? t("copied") : t("copy")}
          </button>
        </>
      ) : (
        <form action={action}>
          <button
            type="submit"
            disabled={pending}
            className="min-h-11 w-full rounded-xl bg-wood text-sm font-semibold text-paper-light disabled:opacity-60"
          >
            {t("create")}
          </button>
          {state && "error" in state && (
            <p role="alert" className="mt-2 text-sm text-brick">
              {t("createError")}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
