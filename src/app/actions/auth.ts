"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cleanDisplayName, INVITE_COOKIE, inviteUrl, isInviteCode } from "@/lib/auth/invite";
import { getViewer } from "@/lib/auth/viewer";
import { siteOrigin } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

/** Guarda el código de la invitación y manda al invitado a iniciar sesión. */
export async function acceptInvite(code: string) {
  if (!isInviteCode(code)) redirect("/");
  const store = await cookies();
  store.set(INVITE_COOKIE, code, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7 });

  const viewer = await getViewer();
  redirect(viewer.state === "anonymous" ? "/entrar" : "/bienvenida");
}

export type RedeemState = { error: "name" | "redeem" } | null;

/** Canjea la invitación guardada: crea el perfil con el nombre elegido. */
export async function redeemInvite(_prev: RedeemState, formData: FormData): Promise<RedeemState> {
  const name = cleanDisplayName(formData.get("name"));
  if (!name) return { error: "name" };

  const store = await cookies();
  const code = store.get(INVITE_COOKIE)?.value;
  if (!isInviteCode(code)) return { error: "redeem" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("redeem_invite", { invite_code: code, name });
  if (error) return { error: "redeem" };

  store.delete(INVITE_COOKIE);
  redirect("/");
}

export type CreateInviteState = { url: string } | { error: true } | null;

/** Crea una invitación de un solo uso y devuelve su enlace. */
export async function createInvite(): Promise<CreateInviteState> {
  const viewer = await getViewer();
  if (viewer.state !== "member") return { error: true };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("invites")
    .insert({ created_by: viewer.userId })
    .select("code")
    .single();
  if (error || !data) return { error: true };

  return { url: inviteUrl(await siteOrigin(), data.code) };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
