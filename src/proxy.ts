import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { loginReturnRedirect } from "@/lib/auth/redirect";
import { supabaseEnv } from "@/lib/supabase/env";

/** Completa la vuelta del login si llega a otra página y refresca la sesión de Supabase en cada petición. */
export async function proxy(request: NextRequest) {
  const loginReturn = loginReturnRedirect(request.nextUrl);
  if (loginReturn) return NextResponse.redirect(loginReturn);

  let response = NextResponse.next({ request });
  const env = supabaseEnv();
  if (!env) return response;

  const supabase = createServerClient(env.url, env.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  await supabase.auth.getClaims();
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|icon-.*|apple-touch-icon.png|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
