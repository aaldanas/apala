import { describe, expect, it } from "vitest";
import { formatRating, isValidRating, RATING_STEPS } from "./rating";

describe("valoraciones", () => {
  it("acepta medias estrellas de 0,5 a 5", () => {
    expect(RATING_STEPS.every(isValidRating)).toBe(true);
  });

  it("rechaza 0, más de 5 y valores que no son medias", () => {
    expect([0, 5.5, 4.3, Number.NaN].some(isValidRating)).toBe(false);
  });

  it("usa coma decimal", () => {
    expect(formatRating(4.5)).toBe("4,5");
    expect(formatRating(3)).toBe("3");
  });
});
