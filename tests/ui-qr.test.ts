// QR codes of the UI library (packages/ui-core/src/qr.ts): sizes, the three finders, the format information as a reader
// decodes it (level, mask, BCH check, both copies), the limit, the SVG path, and one symbol pinned module by module.
import { describe, expect, it } from "vitest";
import { qrMatrix, qrSvgPath } from "../packages/ui-core/src/index";

const OAUTH = "https://claude.ai/oauth/authorize?code=true&client_id=9d1c250a-e61b-44d9-88ed-5944d1962f5e&response_type=code"
  + "&redirect_uri=https%3A%2F%2Fconsole.anthropic.com%2Foauth%2Fcode%2Fcallback&scope=org%3Acreate_api_key+user%3Aprofile"
  + "+user%3Ainference&code_challenge=abc&code_challenge_method=S256&state=xyz";
const url = (n: number) => ("https://example.com/signin?t=" + "a1b2c3d4e5".repeat(100)).slice(0, n);
const LEVEL_BITS = { L: 1, M: 0, Q: 3, H: 2 } as const;

function bch(data5: number): number {
  let rem = data5;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  return ((data5 << 10) | rem) & 0x7fff;
}
// Both copies of the 15 format bits, read as a scanner does.
function formatBits(m: boolean[][]): [number, number] {
  const n = m.length, b = (v: boolean, i: number) => (v ? 1 << i : 0);
  let a = 0, c = 0;
  for (let i = 0; i <= 5; i++) a |= b(m[i][8], i);
  a |= b(m[7][8], 6) | b(m[8][8], 7) | b(m[8][7], 8);
  for (let i = 9; i < 15; i++) a |= b(m[8][14 - i], i);
  for (let i = 0; i < 8; i++) c |= b(m[8][n - 1 - i], i);
  for (let i = 8; i < 15; i++) c |= b(m[n - 15 + i][8], i);
  return [a, c];
}
function hasFinder(m: boolean[][], x0: number, y0: number): boolean {
  for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) {
    const d = Math.max(Math.abs(x - 3), Math.abs(y - 3));
    if (m[y0 + y][x0 + x] !== (d !== 2)) return false;
  }
  return true;
}

describe("qrMatrix", () => {
  it("uses the smallest version: HELLO is 21x21, a 300-char link a valid larger size", () => {
    const m = qrMatrix("HELLO");
    expect(m.length).toBe(21);
    expect(m.every((r) => r.length === 21)).toBe(true);
    for (const t of [url(300), OAUTH, url(600)]) {
      const n = qrMatrix(t).length;
      expect((n - 17) % 4).toBe(0);
      expect(n).toBeGreaterThan(21);
      expect((n - 17) / 4).toBeLessThanOrEqual(20);
    }
    expect(qrMatrix(url(300)).length).toBe(4 * 13 + 17);
    expect(qrMatrix("x".repeat(2331)).length).toBe(177); // version 40 at M
  });

  it("draws the three finders at the corners", () => {
    for (const t of ["HELLO", OAUTH, url(600)]) {
      const m = qrMatrix(t), n = m.length;
      expect(hasFinder(m, 0, 0) && hasFinder(m, n - 7, 0) && hasFinder(m, 0, n - 7)).toBe(true);
    }
  });

  it("writes format bits a reader decodes back to the level and mask, twice", () => {
    for (const ecl of ["L", "M", "Q", "H"] as const) {
      for (let mask = 0; mask < 8; mask++) {
        const [a, c] = formatBits(qrMatrix(OAUTH, { ecl, mask }));
        expect(a).toBe(c);
        const v = a ^ 0x5412;
        expect(bch(v >>> 10)).toBe(v);
        expect(v >>> 13).toBe(LEVEL_BITS[ecl]);
        expect((v >>> 10) & 7).toBe(mask);
      }
    }
    // Without a mask, one of the eight is chosen and written consistently.
    const [a] = formatBits(qrMatrix(OAUTH));
    expect(bch((a ^ 0x5412) >>> 10)).toBe(a ^ 0x5412);
  });

  it("throws for text past version 40", () => {
    expect(() => qrMatrix("x".repeat(2954), { ecl: "L" })).toThrow("too long");
    expect(() => qrMatrix("x".repeat(2953), { ecl: "L" })).not.toThrow();
    expect(() => qrMatrix("é".repeat(1500), { ecl: "L" })).toThrow("too long"); // 3000 bytes in UTF-8
  });

  it("is deterministic", () => {
    expect(qrMatrix(OAUTH)).toEqual(qrMatrix(OAUTH));
    expect(qrMatrix("Écris ça")).toEqual(qrMatrix("Écris ça"));
  });

  it("matches a pinned symbol (HELLO, M, decoded back by a real QR reader)", () => {
    expect(qrMatrix("HELLO").map((r) => r.map((d) => (d ? "#" : ".")).join(""))).toEqual([
      "#######.##.#..#######", "#.....#..##.#.#.....#", "#.###.#..####.#.###.#", "#.###.#.#..#..#.###.#",
      "#.###.#.#...#.#.###.#", "#.....#.#.##..#.....#", "#######.#.#.#.#######", "........#####........",
      "#...#.######.#####..#", "...###..#.###..#.####", "#.##..#.#.##..###..#.", "###..#...#...##.#....",
      "..#.###..#..###...##.", "........###.###..#.##", "#######.##..##...#.#.", "#.....#....##..#...#.",
      "#.###.#.#..#..###.#.#", "#.###.#....##....#.##", "#.###.#..###..####...", "#.....#..#...##......",
      "#######.#...#####.#.#",
    ]);
  });
});

describe("qrSvgPath", () => {
  it("covers exactly the dark modules, offset by the 4-module quiet zone", () => {
    const m = qrMatrix(OAUTH), cells = new Set<string>();
    for (const [, x, y, w] of qrSvgPath(m).matchAll(/M(\d+),(\d+)h(\d+)v1h-\d+z/g)) {
      for (let i = 0; i < Number(w); i++) cells.add(`${Number(x) + i - 4},${Number(y) - 4}`);
    }
    const dark = m.flatMap((r, y) => r.flatMap((d, x) => (d ? [`${x},${y}`] : [])));
    expect(cells.size).toBe(dark.length);
    expect(dark.every((k) => cells.has(k))).toBe(true);
  });
});
