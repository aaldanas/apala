import { describe, expect, it } from "vitest";
import { SPINE_MAX, SPINE_MIN, spineStyle, spineWidth } from "./spine";

describe("grosor del lomo", () => {
  it("es más ancho cuanto más largo es el libro", () => {
    expect(spineWidth(130)).toBeLessThan(spineWidth(360));
    expect(spineWidth(360)).toBeLessThan(spineWidth(650));
  });

  it("tiene un mínimo para poder tocarlo y un máximo para no ocupar media balda", () => {
    expect(spineWidth(40)).toBe(SPINE_MIN);
    expect(spineWidth(1500)).toBe(SPINE_MAX);
  });

  it("sin páginas usa un grosor intermedio", () => {
    expect(spineWidth(null)).toBeGreaterThan(SPINE_MIN);
    expect(spineWidth(null)).toBeLessThan(SPINE_MAX);
  });

  it("el color y el alto no cambian al cambiar las páginas", () => {
    const a = spineStyle("/works/OL1W", 200);
    const b = spineStyle("/works/OL1W", 800);
    expect([a.background, a.height]).toEqual([b.background, b.height]);
    expect(a.width).toBeLessThan(b.width);
  });
});
