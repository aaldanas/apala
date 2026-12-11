import { describe, expect, it } from "vitest";
import es from "../../messages/es.json";
import eu from "../../messages/eu.json";

function keys(obj: object, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    typeof v === "object" && v !== null ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

describe("textos", () => {
  it("castellano y euskera tienen exactamente las mismas claves", () => {
    expect(keys(eu).sort()).toEqual(keys(es).sort());
  });

  it("ningún texto está vacío", () => {
    const empty = [es, eu].flatMap((m) => keys(m).filter((k) => !k.split(".").reduce<unknown>((o, p) => (o as Record<string, unknown>)[p], m)));
    expect(empty).toEqual([]);
  });

  it("en castellano se dice «apala», no «estantería»", () => {
    expect(JSON.stringify(es)).not.toMatch(/estanter[ií]a/i);
  });
});
