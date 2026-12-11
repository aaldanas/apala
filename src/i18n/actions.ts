"use server";

import { cookies } from "next/headers";
import { getViewer } from "@/lib/auth/viewer";
import { createClient } from "@/lib/supabase/server";
import { isLocale, LOCALE_COOKIE } from "./config";

/** Cambia el idioma: lo guarda en la cookie y, si eres miembro, en tu perfil para la próxima vez. */
export async function setLocale(locale: string) {
  if (!isLocale(locale)) return;
  const store = await cookies();
  store.set(LOCALE_COOKIE, locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });

  const viewer = await getViewer();
  if (viewer.state === "member" && viewer.locale !== locale) {
    const supabase = await createClient();
    await supabase.from("profiles").update({ locale }).eq("id", viewer.userId);
  }
}
