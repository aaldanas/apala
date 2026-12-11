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

/** Color, ancho y alto del lomo, siempre iguales para el mismo libro. */
export function spineStyle(seed: string) {
  const h = hash(seed);
  const [background, ink] = SPINES[h % SPINES.length];
  return { background, ink, width: 30 + (h % 5) * 4, height: 104 + ((h >> 3) % 4) * 6 };
}
