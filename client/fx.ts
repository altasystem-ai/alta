// Celebrations, played one after another: a quest completes, xp flies to the bar, a level is gained.
// Pure DOM and one canvas of particles; colours come from the active universe through CSS variables.

const layer = document.createElement("div");
layer.id = "fx";
const sparks = document.createElement("canvas");
sparks.id = "sparks";
document.body.append(sparks, layer);
const g = sparks.getContext("2d")!;

interface P { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number; c: string }
let parts: P[] = [];
let running = false;
/** The player asked the system for less motion: no particles, no flight, no wave; states change at once. */
export const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const css = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || "#f0cf8a";

function tick() {
  const dpr = devicePixelRatio || 1;
  if (sparks.width !== innerWidth * dpr) { sparks.width = innerWidth * dpr; sparks.height = innerHeight * dpr; }
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter(p => p.life < p.max);
  for (const p of parts) {
    p.life++; p.x += p.vx; p.y += p.vy; p.vx *= 0.97; p.vy = p.vy * 0.97 + 0.04;
    const a = 1 - p.life / p.max;
    g.globalAlpha = a; g.fillStyle = p.c; g.shadowColor = p.c; g.shadowBlur = 10;
    g.beginPath(); g.arc(p.x, p.y, p.r * (0.5 + a * 0.5), 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1; g.shadowBlur = 0;
  if (parts.length) requestAnimationFrame(tick); else running = false;
}

export function burst(x: number, y: number, n = 70, colors = [css("--accent"), "#ffffff"]) {
  if (reducedMotion()) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = 2 + Math.random() * 7;
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.5, life: 0, max: 50 + Math.random() * 50, r: 1.5 + Math.random() * 2.5, c: colors[i % colors.length] });
  }
  if (!running) { running = true; requestAnimationFrame(tick); }
}

const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
let chain: Promise<void> = Promise.resolve();
/** Plays effects one after another, never on top of each other. */
export function queue(fn: () => Promise<void>) { chain = chain.then(fn).catch(() => {}); return chain; }
export const idle = () => chain;

/** Just above the guide's card while it is open (the banner never covers the narrator's line), else null. */
function aboveGuide(room: number): number | null {
  const card = document.querySelector<HTMLElement>("#guide:not([hidden]) .gCard");
  return card ? Math.max(room / 2 + 8, card.getBoundingClientRect().top - room / 2 - 8) : null;
}

export function questDone(label: string, title: string, xp: string) {
  return queue(async () => {
    const b = document.createElement("div");
    b.className = "fx-quest";
    const top = aboveGuide(110);
    if (top !== null) { b.classList.add("above"); b.style.top = `${top}px`; }
    b.innerHTML = `<div class="fx-ring"></div><small></small><b></b><span></span>`;
    b.querySelector("small")!.textContent = label;
    b.querySelector("b")!.textContent = title;
    b.querySelector("span")!.textContent = xp;
    if (reducedMotion()) b.classList.add("still");
    layer.append(b);
    // The guide's card may still be moving (a step folding, the next one opening): the banner follows its top edge.
    if (top !== null) {
      const follow = () => { const t = aboveGuide(110); if (t !== null) b.style.top = `${t}px`; if (b.isConnected) requestAnimationFrame(follow); };
      requestAnimationFrame(follow);
    }
    const y = top ?? innerHeight * 0.36;
    burst(innerWidth / 2, y, top !== null ? 40 : 90);
    await wait(reducedMotion() ? 1200 : 1700);
    if (!reducedMotion()) flyXp(xp, top !== null ? parseFloat(b.style.top) : y);
    b.classList.add("out");
    await wait(450);
    b.remove();
  });
}

/** "+xp" rising from the banner into the xp bar, which glows when it lands. */
function flyXp(label: string, from: number) {
  const bar = document.getElementById("xpBar");
  if (!bar) return;
  const r = bar.getBoundingClientRect();
  const f = document.createElement("div");
  f.className = "fx-fly";
  f.textContent = label;
  f.style.left = `${innerWidth / 2}px`; f.style.top = `${from + 30}px`;
  layer.append(f);
  requestAnimationFrame(() => { f.style.left = `${r.left + r.width * 0.8}px`; f.style.top = `${r.top}px`; f.style.opacity = "0.2"; f.style.transform = "translate(-50%,-50%) scale(.6)"; });
  setTimeout(() => {
    f.remove();
    bar.parentElement?.classList.add("fx-glow");
    burst(r.left + r.width * 0.8, r.top + r.height / 2, 24);
    setTimeout(() => bar.parentElement?.classList.remove("fx-glow"), 900);
  }, 800);
}

export function levelUp(label: string, n: number) {
  return queue(async () => {
    const b = document.createElement("div");
    b.className = "fx-level";
    b.innerHTML = `<div class="fx-flash"></div><div class="fx-rings"><i></i><i></i><i></i></div><b></b><small></small>`;
    b.querySelector("b")!.textContent = String(n);
    b.querySelector("small")!.textContent = label;
    if (reducedMotion()) b.classList.add("still");
    layer.append(b);
    burst(innerWidth / 2, innerHeight / 2, 160, [css("--accent"), "#ffffff", css("--ok")]);
    document.getElementById("lvlOrb")?.classList.add("fx-pop");
    await wait(2400);
    b.classList.add("out");
    document.getElementById("lvlOrb")?.classList.remove("fx-pop");
    await wait(500);
    b.remove();
  });
}

/** A step ticked: a small burst where it is. */
export function stepDone(el: Element | null) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  burst(r.left + 12, r.top + 14, 18);
}
