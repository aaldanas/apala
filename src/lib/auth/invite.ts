/** Cookie donde se guarda el código de invitación mientras el invitado inicia sesión. */
export const INVITE_COOKIE = "apala_invite";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Los códigos de invitación son UUID; cualquier otra cosa se descarta sin consultar la base de datos. */
export function isInviteCode(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value);
}

export function inviteUrl(origin: string, code: string): string {
  return `${origin.replace(/\/$/, "")}/invitacion/${code}`;
}

/** Limpia el nombre que escribe el invitado: sin espacios sobrantes y como mucho 60 caracteres. */
export function cleanDisplayName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.trim().replace(/\s+/g, " ").slice(0, 60);
  return name.length > 0 ? name : null;
}
