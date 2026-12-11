"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { isEmailRateLimit } from "@/lib/auth/redirect";
import { createClient } from "@/lib/supabase/client";

type Status = "idle" | "sending" | "sent" | "error" | "wait";

/** Entrar con enlace mágico por email o con Google (RF-01). */
export function LoginForm() {
  const t = useTranslations("Auth");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");

  const callback = () => `${window.location.origin}/auth/callback`;

  async function sendLink(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    const { error } = await createClient().auth.signInWithOtp({
      email,
      options: { emailRedirectTo: callback() },
    });
    setStatus(!error ? "sent" : isEmailRateLimit(error) ? "wait" : "error");
  }

  async function withGoogle() {
    await createClient().auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback() } });
  }

  if (status === "sent") {
    return (
      <p role="status" className="rounded-2xl border border-sand bg-paper-light p-5 font-serif text-base leading-relaxed">
        {t("sent", { email })}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={withGoogle}
        className="min-h-13 rounded-xl bg-wood text-[15px] font-semibold text-paper-light"
      >
        {t("google")}
      </button>
      <p className="text-center text-sm text-ink-soft">{t("or")}</p>
      <form onSubmit={sendLink} className="flex flex-col gap-3">
        <label htmlFor="email" className="text-xs font-semibold uppercase tracking-[.08em] text-wood">
          {t("emailLabel")}
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t("emailPlaceholder")}
          className="min-h-13 rounded-xl border-[1.5px] border-[#d7c9af] bg-paper-light px-4 text-base"
        />
        <button
          type="submit"
          disabled={status === "sending"}
          className="min-h-13 rounded-xl border-[1.5px] border-wood text-[15px] font-semibold text-ink disabled:opacity-60"
        >
          {status === "sending" ? t("sending") : t("sendLink")}
        </button>
        {(status === "error" || status === "wait") && (
          <p role="alert" className="text-sm text-brick">
            {t(status === "wait" ? "wait" : "error")}
          </p>
        )}
      </form>
    </div>
  );
}
