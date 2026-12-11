/** Colores de lomo de las maquetas: fondo y tinta con contraste suficiente. */
const SPINES = [
  ["#2f5d50", "#f3e9d2"],
  ["#c9a227", "#2a1e0e"],
  ["#1f3a5f", "#f1e6cf"],
  ["#a23b2a", "#f6e7d0"],
  ["#d8c9a8", "#2b2116"],
  ["#b5562f", "#fbebd3"],
  ["#e4dccb", "#23303a"],
  ["#3b3a36", "#e9dcc0"],
  ["#6e8b74", "#f5eedc"],
  ["#5b3f6b", "#f0e4d2"],
] as const;

function hash(text: string): number {
  let h = 0;
  for (const char of text) h = (h * 31 + char.charCodeAt(0)) >>> 0;
  return h;
}

/** Grosor mínimo y máximo de un lomo en píxeles: fácil de tocar y sin ocupar media balda. */
export const SPINE_MIN = 22;
export const SPINE_MAX = 56;
const SPINE_UNKNOWN = 34;

/** Grosor según las páginas: más ancho cuanto más largo es el libro. Sin páginas, un grosor intermedio. */
export function spineWidth(pages: number | null | undefined): number {
  if (!pages || pages <= 0) return SPINE_UNKNOWN;
  return Math.round(Math.min(SPINE_MAX, Math.max(SPINE_MIN, 18 + pages * 0.045)));
}

/** Color, ancho y alto del lomo. El color y el alto son siempre iguales para el mismo libro; el ancho sale de sus páginas. */
export function spineStyle(seed: string, pages?: number | null) {
  const h = hash(seed);
  const [background, ink] = SPINES[h % SPINES.length];
  return { background, ink, width: spineWidth(pages), height: 104 + ((h >> 3) % 4) * 6 };
}
