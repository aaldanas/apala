"use server";

import { revalidatePath } from "next/cache";
import { getViewer } from "@/lib/auth/viewer";
import { cleanBio, isPhotoDataUrl } from "@/lib/profile/profile";
import { createClient } from "@/lib/supabase/server";

async function member() {
  const viewer = await getViewer();
  if (viewer.state !== "member") throw new Error("not_member");
  return { me: viewer.userId, supabase: await createClient() };
}

/** Guarda la descripción breve del perfil. Vacía la quita. */
export async function setBio(text: string): Promise<boolean> {
  try {
    const { me, supabase } = await member();
    const { error } = await supabase.from("profiles").update({ bio: cleanBio(text) }).eq("id", me);
    if (error) return false;
    revalidatePath("/", "layout");
    return true;
  } catch {
    return false;
  }
}

/** Guarda la foto de perfil (ya reducida en el navegador) y devuelve su nueva dirección. */
export async function setPhoto(dataUrl: string): Promise<string | null> {
  if (typeof dataUrl !== "string" || !isPhotoDataUrl(dataUrl)) return null;
  try {
    const { me, supabase } = await member();
    const { error } = await supabase.from("profile_photos").upsert({ user_id: me, image: dataUrl });
    if (error) return null;
    const { data } = await supabase.from("profiles").select("avatar_url").eq("id", me).single();
    revalidatePath("/", "layout");
    return data?.avatar_url ?? null;
  } catch {
    return null;
  }
}

/** Quita la foto de perfil. */
export async function removePhoto(): Promise<boolean> {
  try {
    const { me, supabase } = await member();
    const { error } = await supabase.from("profile_photos").delete().eq("user_id", me);
    if (error) return false;
    revalidatePath("/", "layout");
    return true;
  } catch {
    return false;
  }
}
