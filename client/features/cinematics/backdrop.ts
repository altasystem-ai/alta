// The scene's own backdrop: a canvas painted from the palette of a world (no picture, no asset), with drifting motes
// in three depths, a soft glow at the centre, and a particle layer for bursts. A `pan` moves and scales the field, so a
// trailer can play without the game (the standalone player, the waiting room) or before the world is drawn (boot).
// No game import: the standalone player uses this file as it is.

export interface Palette { bg: string; bg2: string; ink: string; accent: string; ok?: string }
export const DEFAULT_PALETTE: Palette = { bg: "#05060a", bg2: "#1a1d26", ink: "#f3f1ec", accent: "#f0cf8a", ok: "#8fd69a" };

interface Mote { x: number; y: number; z: number; r: number; tw: number }
interface Spark { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number; c: string }

export interface Backdrop {
  canvas: HTMLCanvasElement;
  /** Moves the field towards an offset and a scale, over `ms`. */
  panTo(dx: number, dy: number, zoom: number, ms: number): void;
  /** A burst of sparks at a screen position. */
  burst(x: number, y: number, n?: number, colors?: string[]): void;
  /** Paints the field (own backdrop) or only the sparks (over the live world). */
  setOpaque(on: boolean): void;
  stop(): void;
}

const ease = (t: number) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

/** A stable number from a string: the same `pan` target always goes to the same place of the field. */
export function hashOf(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967295;
}

export function makeBackdrop(parent: HTMLElement, pal: Palette, opaque: boolean): Backdrop {
  const canvas = document.createElement("canvas");
  canvas.className = "cineBack";
  parent.prepend(canvas);
  const g = canvas.getContext("2d")!;
  // A fixed seed: the same field every time.
  let seed = 1234567;
  const rand = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const motes: Mote[] = Array.from({ length: 160 }, () => ({ x: rand() * 2 - 1, y: rand() * 2 - 1, z: 1 + Math.floor(rand() * 3), r: 0.6 + rand() * 1.8, tw: rand() * 6.28 }));
  let sparks: Spark[] = [];
  const cam = { x: 0, y: 0, z: 1 };
  let from = { ...cam }, to = { ...cam }, t0 = 0, dur = 1;
  let live = true, painted = opaque;
  const start = performance.now();

  function frame(now: number) {
    if (!live) return;
    const dpr = devicePixelRatio || 1, w = innerWidth, h = innerHeight;
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const k = Math.min(1, (now - t0) / dur), e = ease(k);
    cam.x = from.x + (to.x - from.x) * e; cam.y = from.y + (to.y - from.y) * e; cam.z = from.z + (to.z - from.z) * e;
    g.clearRect(0, 0, w, h);
    if (painted) {
      const grad = g.createRadialGradient(w / 2 - cam.x * 0.2, h * 0.45 - cam.y * 0.2, 0, w / 2, h / 2, Math.max(w, h) * 0.75);
      grad.addColorStop(0, pal.bg2); grad.addColorStop(1, pal.bg);
      g.fillStyle = grad; g.fillRect(0, 0, w, h);
      const t = (now - start) / 1000;
      // The glow at the centre of the field breathes slowly.
      const cx = w / 2 - cam.x * 0.6, cy = h / 2 - cam.y * 0.6, gr = Math.min(w, h) * 0.22 * cam.z * (1 + 0.04 * Math.sin(t * 0.8));
      const glow = g.createRadialGradient(cx, cy, 0, cx, cy, gr);
      glow.addColorStop(0, pal.accent + "55"); glow.addColorStop(1, pal.accent + "00");
      g.fillStyle = glow; g.fillRect(cx - gr, cy - gr, gr * 2, gr * 2);
      for (const m of motes) {
        const par = m.z * 0.35;
        let x = (m.x * w * 0.7 - cam.x * par) * cam.z + w / 2, y = (m.y * h * 0.7 - cam.y * par + t * 6 * m.z) * cam.z + h / 2;
        x = ((x % w) + w) % w; y = ((y % h) + h) % h;
        g.globalAlpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(t * 1.3 + m.tw)) * (m.z / 3);
        g.fillStyle = m.z === 3 ? pal.accent : pal.ink;
        g.beginPath(); g.arc(x, y, m.r * (0.6 + m.z * 0.25) * cam.z, 0, 6.283); g.fill();
      }
      g.globalAlpha = 1;
    }
    sparks = sparks.filter(p => p.life < p.max);
    for (const p of sparks) {
      p.life++; p.x += p.vx; p.y += p.vy; p.vx *= 0.97; p.vy = p.vy * 0.97 + 0.03;
      g.globalAlpha = 1 - p.life / p.max; g.fillStyle = p.c; g.shadowColor = p.c; g.shadowBlur = 10;
      g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.283); g.fill();
    }
    g.globalAlpha = 1; g.shadowBlur = 0;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return {
    canvas,
    panTo(dx, dy, zoom, ms) { from = { ...cam }; to = { x: dx, y: dy, z: zoom }; t0 = performance.now(); dur = Math.max(1, ms); },
    burst(x, y, n = 70, colors = [pal.accent, pal.ink]) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.283, s = 2 + Math.random() * 6;
        sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.2, life: 0, max: 45 + Math.random() * 50, r: 1.2 + Math.random() * 2.4, c: colors[i % colors.length] });
      }
    },
    setOpaque(on) { painted = on; },
    stop() { live = false; canvas.remove(); },
  };
}
