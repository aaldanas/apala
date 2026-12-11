import { describe, expect, it } from "vitest";
import { isValidProgress, progressPercent } from "./progress";

describe("progressPercent", () => {
  it("calcula el porcentaje redondeando hacia abajo", () => {
    expect(progressPercent(120, 412)).toBe(29);
    expect(progressPercent(411, 412)).toBe(99);
    expect(progressPercent(412, 412)).toBe(100);
    expect(progressPercent(0, 412)).toBe(0);
  });

  it("no hay porcentaje sin página o sin total", () => {
    expect(progressPercent(null, 412)).toBeNull();
    expect(progressPercent(50, null)).toBeNull();
    expect(progressPercent(50, 0)).toBeNull();
  });

  it("nunca pasa del 100 %", () => {
    expect(progressPercent(500, 412)).toBe(100);
  });
});

describe("isValidProgress", () => {
  it("acepta páginas enteras dentro del libro", () => {
    expect(isValidProgress(120, 412)).toBe(true);
    expect(isValidProgress(0, null)).toBe(true);
    expect(isValidProgress(412, 412)).toBe(true);
  });

  it("rechaza páginas negativas, con decimales o fuera del libro", () => {
    expect(isValidProgress(-1, 412)).toBe(false);
    expect(isValidProgress(1.5, 412)).toBe(false);
    expect(isValidProgress(413, 412)).toBe(false);
    expect(isValidProgress(10, 0)).toBe(false);
    expect(isValidProgress("10", 412)).toBe(false);
  });
});
