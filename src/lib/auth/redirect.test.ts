import { describe, expect, it } from "vitest";
import { isEmailRateLimit, loginReturnRedirect } from "./redirect";

const at = (path: string) => loginReturnRedirect(new URL(path, "https://apala.vercel.app"))?.toString() ?? null;

describe("vuelta del login", () => {
  it("si el código llega a la portada, lo lleva a /auth/callback", () => {
    expect(at("/?code=abc")).toBe("https://apala.vercel.app/auth/callback?code=abc");
  });

  it("no toca /auth/callback ni las páginas normales", () => {
    expect(at("/auth/callback?code=abc")).toBeNull();
    expect(at("/entrar")).toBeNull();
  });

  it("si Supabase devuelve un error (enlace caducado), lleva a /entrar con aviso", () => {
    expect(at("/?error=access_denied&error_code=otp_expired&error_description=x")).toBe(
      "https://apala.vercel.app/entrar?error=1",
    );
  });

  it("reconoce el límite de un correo por minuto", () => {
    expect(isEmailRateLimit({ status: 429 })).toBe(true);
    expect(isEmailRateLimit({ code: "over_email_send_rate_limit" })).toBe(true);
    expect(isEmailRateLimit({ status: 500 })).toBe(false);
    expect(isEmailRateLimit(null)).toBe(false);
  });
});
