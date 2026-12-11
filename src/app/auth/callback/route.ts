import { NextResponse, type NextRequest } from "next/server";
import { isLocale, LOCALE_COOKIE } from "@/i18n/config";
import { createClient } from "@/lib/supabase/server";

/** Vuelta del enlace mágico o de Google: cambia el código por una sesión y entra en la app. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const response = NextResponse.redirect(`${origin}/`);
      // Al entrar, se aplica el idioma guardado en tu perfil (RF-21).
      const { data: profile } = await supabase.from("profiles").select("locale").eq("id", data.user.id).maybeSingle();
      if (isLocale(profile?.locale)) {
        response.cookies.set(LOCALE_COOKIE, profile.locale, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
      }
      return response;
    }
  }

  return NextResponse.redirect(`${origin}/entrar?error=1`);
}
