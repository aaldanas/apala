import { createClient } from "@/lib/supabase/server";
import { supabaseEnv } from "@/lib/supabase/env";

export type Viewer =
  | { state: "anonymous" }
  | { state: "no-profile"; userId: string }
  | {
      state: "member";
      userId: string;
      displayName: string;
      locale: string;
      showWantInFeed: boolean;
      bio: string | null;
      avatarUrl: string | null;
    };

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
    .select("display_name, locale, show_want_in_feed, bio, avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  return profile
    ? {
        state: "member",
        userId: user.id,
        displayName: profile.display_name,
        locale: profile.locale,
        showWantInFeed: profile.show_want_in_feed,
        bio: profile.bio,
        avatarUrl: profile.avatar_url,
      }
    : { state: "no-profile", userId: user.id };
}
