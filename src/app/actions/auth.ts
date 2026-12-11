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

export type GroupInvite = { code: string; url: string; uses: number; expiresAt: string };
export type CreateInviteState = { invite: GroupInvite } | { error: true } | null;

/** El enlace de grupo vigente de un miembro, si tiene uno. */
export async function getActiveInvite(userId: string): Promise<GroupInvite | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("invites")
    .select("code, uses, max_uses, expires_at")
    .eq("created_by", userId)
    .is("revoked_at", null)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(5);
  const row = (data ?? []).find((r) => r.max_uses === null || r.uses < r.max_uses);
  if (!row) return null;
  return { code: row.code, url: inviteUrl(await siteOrigin(), row.code), uses: row.uses, expiresAt: row.expires_at };
}

/** Crea un enlace de grupo: vale para varias personas durante 30 días (RF-02). */
export async function createInvite(): Promise<CreateInviteState> {
  const viewer = await getViewer();
  if (viewer.state !== "member") return { error: true };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("invites")
    .insert({ created_by: viewer.userId })
    .select("code, uses, expires_at")
    .single();
  if (error || !data) return { error: true };

  return {
    invite: { code: data.code, url: inviteUrl(await siteOrigin(), data.code), uses: data.uses, expiresAt: data.expires_at },
  };
}

/** Anula un enlace de grupo para que deje de valer. */
export async function revokeInvite(code: string): Promise<boolean> {
  const viewer = await getViewer();
  if (viewer.state !== "member" || !isInviteCode(code)) return false;
  const supabase = await createClient();
  const { error } = await supabase
    .from("invites")
    .update({ revoked_at: new Date().toISOString() })
    .eq("code", code)
    .eq("created_by", viewer.userId);
  return !error;
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
