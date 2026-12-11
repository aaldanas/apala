import { type NextRequest } from "next/server";
import { isUuid } from "@/lib/auth/invite";
import { decodePhotoDataUrl } from "@/lib/profile/profile";
import { createClient } from "@/lib/supabase/server";

/**
 * Foto de perfil de un miembro. Solo la ven los miembros (lo decide la RLS de
 * profile_photos). La dirección cambia con cada foto nueva (?v=…), así que se
 * puede guardar en caché mucho tiempo.
 */
export async function GET(_request: NextRequest, ctx: RouteContext<"/foto/[id]">) {
  const { id } = await ctx.params;
  if (!isUuid(id)) return new Response(null, { status: 404 });

  const supabase = await createClient();
  const { data } = await supabase.from("profile_photos").select("image").eq("user_id", id).maybeSingle();
  const photo = data ? decodePhotoDataUrl(data.image) : null;
  if (!photo) return new Response(null, { status: 404 });

  return new Response(photo.bytes as BodyInit, {
    headers: {
      "Content-Type": photo.type,
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
