"use server";

import { revalidatePath } from "next/cache";
import { isUuid } from "@/lib/auth/invite";
import { getViewer } from "@/lib/auth/viewer";
import { addComment, deleteComment, setFollowing, setReaction } from "@/lib/social/data";
import { createClient } from "@/lib/supabase/server";

async function member() {
  const viewer = await getViewer();
  if (viewer.state !== "member") throw new Error("not_member");
  return { me: viewer.userId, name: viewer.displayName, supabase: await createClient() };
}

export async function follow(personId: string, on: boolean): Promise<boolean> {
  if (!isUuid(personId)) return false;
  try {
    const { me, supabase } = await member();
    if (me === personId) return false;
    await setFollowing(supabase, me, personId, on);
    revalidatePath("/feed");
    return true;
  } catch {
    return false;
  }
}

export async function react(activityId: string, on: boolean): Promise<boolean> {
  if (!isUuid(activityId)) return false;
  try {
    const { me, supabase } = await member();
    await setReaction(supabase, me, activityId, on);
    return true;
  } catch {
    return false;
  }
}

export type NewComment = { id: string; userId: string; name: string; body: string; createdAt: string };

export async function comment(activityId: string, body: string): Promise<NewComment | null> {
  if (!isUuid(activityId)) return null;
  try {
    const { me, name, supabase } = await member();
    const saved = await addComment(supabase, me, activityId, body);
    return saved ? { id: saved.id, userId: me, name, body: body.trim().slice(0, 1000), createdAt: saved.created_at } : null;
  } catch {
    return null;
  }
}

export async function uncomment(commentId: string): Promise<boolean> {
  if (!isUuid(commentId)) return false;
  try {
    const { me, supabase } = await member();
    await deleteComment(supabase, me, commentId);
    return true;
  } catch {
    return false;
  }
}

/** Ajuste: si «Quiero leer» aparece en el feed de los demás (RF-20). */
export async function setShowWantInFeed(on: boolean): Promise<boolean> {
  try {
    const { me, supabase } = await member();
    const { error } = await supabase.from("profiles").update({ show_want_in_feed: on }).eq("id", me);
    return !error;
  } catch {
    return false;
  }
}
