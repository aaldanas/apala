/**
 * Si Supabase devuelve al usuario a una página que no es /auth/callback
 * (por ejemplo a la portada, cuando la Redirect URL no está en su lista),
 * el código de acceso llega igualmente en ?code=. Esta función dice a dónde
 * reenviarlo para completar el inicio de sesión, o null si no hace falta.
 */
export function loginReturnRedirect(url: URL): URL | null {
  if (url.pathname === "/auth/callback") return null;

  if (url.searchParams.has("code")) {
    const target = new URL("/auth/callback", url);
    target.searchParams.set("code", url.searchParams.get("code")!);
    return target;
  }

  if (url.searchParams.has("error_code") || url.searchParams.has("error_description")) {
    const target = new URL("/entrar", url);
    target.searchParams.set("error", "1");
    return target;
  }

  return null;
}

/** ¿El error de Supabase es el límite de un correo por minuto? */
export function isEmailRateLimit(error: { status?: number; code?: string } | null): boolean {
  return !!error && (error.status === 429 || error.code === "over_email_send_rate_limit");
}
