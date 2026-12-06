// A small reader of the UI library's CSS for tests: the declarations of a rule, and colour values resolved the way a
// browser would for the subset the themes use (hex, rgb/rgba, transparent, var() with fallbacks, color-mix in srgb).
export type RGBA = [number, number, number, number];

/** The custom properties declared in the blocks of `css` whose selector matches `selector` exactly (after trim). */
export function decls(css: string, selector: (sel: string) => boolean): Record<string, string> {
  const out: Record<string, string> = {};
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const m of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!selector(m[1].trim())) continue;
    for (const d of m[2].matchAll(/(--[a-zA-Z0-9-]+)\s*:\s*([^;]+);/g)) out[d[1]] = d[2].trim();
  }
  return out;
}

function hex(s: string): RGBA | null {
  const m = /^#([0-9a-f]{3,8})$/i.exec(s.trim());
  if (!m) return null;
  let h = m[1];
  if (h.length <= 4) h = [...h].map(c => c + c).join("");
  const n = (i: number) => parseInt(h.slice(i, i + 2), 16);
  return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1];
}
/** Splits on commas at depth 0. */
function args(s: string): string[] {
  const out: string[] = []; let depth = 0, cur = "";
  for (const c of s) {
    if (c === "(") depth++;
    if (c === ")") depth--;
    if (c === "," && depth === 0) { out.push(cur.trim()); cur = ""; } else cur += c;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
/** Resolves a colour expression with the custom properties in scope. */
export function color(expr: string, scope: Record<string, string>, depth = 0): RGBA {
  if (depth > 30) throw new Error(`too deep: ${expr}`);
  const e = expr.trim();
  if (e === "transparent") return [0, 0, 0, 0];
  const hx = hex(e);
  if (hx) return hx;
  let m = /^rgba?\((.*)\)$/i.exec(e);
  if (m) { const a = args(m[1]).map(Number); return [a[0], a[1], a[2], a[3] ?? 1]; }
  m = /^var\((.*)\)$/.exec(e);
  if (m) {
    const [name, ...fb] = args(m[1]);
    const v = scope[name];
    return color(v !== undefined ? v : fb.join(", "), scope, depth + 1);
  }
  m = /^color-mix\(in srgb,(.*)\)$/.exec(e);
  if (m) {
    const [a, b] = args(m[1]);
    const pa = /^(.*?)\s+(\d+(?:\.\d+)?)%$/.exec(a), pb = /^(.*?)\s+(\d+(?:\.\d+)?)%$/.exec(b);
    const wa = pa ? +pa[2] / 100 : pb ? 1 - +pb[2] / 100 : .5;
    const ca = color(pa ? pa[1] : a, scope, depth + 1), cb = color(pb ? pb[1] : b, scope, depth + 1);
    // Premultiplied interpolation, as the spec says.
    const alpha = ca[3] * wa + cb[3] * (1 - wa);
    if (!alpha) return [0, 0, 0, 0];
    const ch = (i: number) => (ca[i] * ca[3] * wa + cb[i] * cb[3] * (1 - wa)) / alpha;
    return [ch(0), ch(1), ch(2), alpha];
  }
  throw new Error(`unknown colour: ${e}`);
}
/** A colour laid over an opaque one. */
export const over = (top: RGBA, under: RGBA): RGBA => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3])).concat(1) as RGBA;
const lum = (c: RGBA) => {
  const f = (v: number) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
};
export function contrast(a: RGBA, b: RGBA): number {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
