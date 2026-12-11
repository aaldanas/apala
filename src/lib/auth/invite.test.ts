import { describe, expect, it } from "vitest";
import { cleanDisplayName, inviteUrl, isInviteCode } from "./invite";

describe("invitaciones", () => {
  it("solo acepta códigos con forma de UUID", () => {
    expect(isInviteCode("0b7e4c1a-1f2d-4c3b-9a8e-123456789abc")).toBe(true);
    expect(isInviteCode("hola")).toBe(false);
    expect(isInviteCode("0b7e4c1a-1f2d-4c3b-9a8e-123456789abc' or 1=1")).toBe(false);
    expect(isInviteCode(undefined)).toBe(false);
  });

  it("construye el enlace sin barras dobles", () => {
    expect(inviteUrl("https://apala.app/", "abc")).toBe("https://apala.app/invitacion/abc");
  });

  it("limpia el nombre del invitado", () => {
    expect(cleanDisplayName("  Ane   Etxeberria ")).toBe("Ane Etxeberria");
    expect(cleanDisplayName("   ")).toBeNull();
    expect(cleanDisplayName("x".repeat(80))).toHaveLength(60);
    expect(cleanDisplayName(null)).toBeNull();
  });
});
