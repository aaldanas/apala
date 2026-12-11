"use server";

import { revalidatePath } from "next/cache";
import { getViewer } from "@/lib/auth/viewer";
import { markAllRead } from "@/lib/social/notifications";
import { createClient } from "@/lib/supabase/server";

/** Marca como leídos todos tus avisos (al abrir la página de avisos). */
export async function markNotificationsRead(): Promise<boolean> {
  const viewer = await getViewer();
  if (viewer.state !== "member") return false;
  try {
    await markAllRead(await createClient(), viewer.userId);
    revalidatePath("/", "layout");
    return true;
  } catch {
    return false;
  }
}
