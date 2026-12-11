import { createClient } from "@/lib/supabase/server";
import { supabaseEnv } from "@/lib/supabase/env";

export type Viewer =
  | { state: "anonymous" }
  | { state: "no-profile"; userId: string }
  | { state: "member"; userId: string; displayName: string };

/** Quién está mirando: sin sesión, con sesión pero sin canjear invitación, o miembro. */
export async function getViewer(): Promise<Viewer> {
  if (!supabaseEnv()) return { state: "anonymous" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { state: "anonymous" };

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();

  return profile
    ? { state: "member", userId: user.id, displayName: profile.display_name }
    : { state: "no-profile", userId: user.id };
}
