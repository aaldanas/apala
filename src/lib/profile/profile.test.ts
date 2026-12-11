import { describe, expect, it } from "vitest";
import { BIO_MAX, cleanBio, decodePhotoDataUrl, isPhotoDataUrl, PHOTO_MAX_CHARS } from "./profile";

describe("cleanBio", () => {
  it("quita espacios y deja vacío como sin descripción", () => {
    expect(cleanBio("  Leo novela negra  ")).toBe("Leo novela negra");
    expect(cleanBio("   ")).toBeNull();
  });

  it("no pasa de 160 caracteres", () => {
    expect(cleanBio("a".repeat(300))).toHaveLength(BIO_MAX);
  });
});

describe("fotos", () => {
  const png = "data:image/png;base64,iVBORw0KGgo=";

  it("acepta una imagen pequeña en base64", () => {
    expect(isPhotoDataUrl(png)).toBe(true);
    expect(decodePhotoDataUrl(png)).toEqual({ type: "image/png", bytes: Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) });
  });

  it("rechaza lo que no es una imagen o es demasiado grande", () => {
    expect(isPhotoDataUrl("data:image/svg+xml;base64,PHN2Zz4=")).toBe(false);
    expect(isPhotoDataUrl("https://example.com/yo.jpg")).toBe(false);
    expect(isPhotoDataUrl(`data:image/jpeg;base64,${"A".repeat(PHOTO_MAX_CHARS)}`)).toBe(false);
    expect(decodePhotoDataUrl("data:text/html;base64,PGI+")).toBeNull();
  });
});
