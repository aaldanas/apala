"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import type { CreateInviteState, GroupInvite } from "@/app/actions/auth";

type Props = {
  initial: GroupInvite | null;
  createInvite: () => Promise<CreateInviteState>;
  revokeInvite: (code: string) => Promise<boolean>;
};

/** Enlace de grupo: se crea una vez, se comparte con todos y se puede anular (RF-02). */
export function InviteCard({ initial, createInvite, revokeInvite }: Props) {
  const t = useTranslations("Invite");
  const format = useFormatter();
  const [invite, setInvite] = useState(initial);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  function create() {
    startTransition(async () => {
      const result = await createInvite();
      if (result && "invite" in result) {
        setInvite(result.invite);
        setError(false);
      } else setError(true);
    });
  }

  function revoke(code: string) {
    startTransition(async () => {
      if (await revokeInvite(code)) setInvite(null);
      else setError(true);
    });
  }

  async function copy(url: string) {
    await navigator.clipboard.writeText(url);
    setCopied(true);
  }

  const primary = "min-h-11 rounded-xl bg-wood text-sm font-semibold text-paper-light disabled:opacity-60";

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-sand bg-paper-light p-4">
      <h2 className="font-display text-lg font-semibold">{t("create")}</h2>
      <p className="text-sm leading-relaxed text-ink-soft">{t("createHint")}</p>
      {invite ? (
        <>
          <output className="break-all rounded-lg bg-paper px-3 py-2 text-sm">{invite.url}</output>
          <p className="text-xs text-ink-soft">
            {t("used", { count: invite.uses })} ·{" "}
            {t("expires", { date: format.dateTime(new Date(invite.expiresAt), { day: "numeric", month: "long" }) })}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => copy(invite.url)} className={primary}>
              {copied ? t("copied") : t("copy")}
            </button>
            {canShare ? (
              <button
                type="button"
                onClick={() => navigator.share({ title: "Apala", text: t("shareText"), url: invite.url }).catch(() => {})}
                className="min-h-11 rounded-xl bg-sand text-sm font-semibold text-ink"
              >
                {t("share")}
              </button>
            ) : (
              <span />
            )}
          </div>
          <button type="button" disabled={pending} onClick={() => revoke(invite.code)} className="min-h-11 text-sm font-medium text-brick">
            {t("revoke")}
          </button>
        </>
      ) : (
        <button type="button" disabled={pending} onClick={create} className={primary}>
          {t("createLink")}
        </button>
      )}
      {error && (
        <p role="alert" className="text-sm text-brick">
          {t("createError")}
        </p>
      )}
    </section>
  );
}
