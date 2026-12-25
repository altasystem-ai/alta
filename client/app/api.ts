// Talks to the local server (server/server.mjs). The token comes once in the address (?t=...), is kept for this tab
// only and removed from the address bar. Without a server (vite dev, a static copy) the game falls back to the demo
// state and keeps its save in this browser.

const KEY = "alta.token";
const query = new URLSearchParams(location.search);
const fromUrl = query.get("t");
if (fromUrl) {
  sessionStorage.setItem(KEY, fromUrl);
  query.delete("t");
  history.replaceState(null, "", location.pathname + (query.size ? "?" + query.toString() : ""));
}
export const token = () => sessionStorage.getItem(KEY) ?? "";

export async function call(path: string, init: RequestInit = {}): Promise<any> {
  const r = await fetch(path, { ...init, headers: { "X-Alta-Token": token(), "Content-Type": "application/json", ...(init.headers ?? {}) } });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(body.error ?? `${path}: ${r.status}`), { status: r.status, body });
  return body;
}

export const fetchWorld = () => call("/api/world").catch(() => null);
// `fresh`: the server runs its read-only checks again now ("Check again" after a sign-in).
export const fetchGame = (fresh = false) => call(fresh ? "/api/game?fresh=1" : "/api/game").catch(() => null);
export const askAgent = (agent: string, text: string) => call("/api/ask", { method: "POST", body: JSON.stringify({ agent, text }) });

/** Only a copy with no server (404) keeps the save in this browser alone: a server that does not answer now is asked again at the next save. */
let serverSave = true;
/** The save as the server last had it from this page: only what changed since is sent, so what another page wrote stays. */
let kept: unknown = {}, sent = 0, held = 0;
export async function loadSave(): Promise<any> {
  try { const save = await call("/api/save"); kept = structuredClone(save); return save; } catch (e) {
    if ((e as { status?: number }).status === 404) serverSave = false;
    try { return JSON.parse(localStorage.getItem("world.save") ?? "{}"); } catch { return {}; }
  }
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
/** What makes `next` of `was` (JSON merge patch, RFC 7396), or undefined when they are the same. */
export function changesOf(was: unknown, next: unknown): unknown {
  if (!isObj(was) || !isObj(next)) return JSON.stringify(was) === JSON.stringify(next) ? undefined : next;
  const out: Record<string, unknown> = {};
  for (const k of new Set([...Object.keys(was), ...Object.keys(next)])) {
    const c = next[k] === undefined ? (was[k] === undefined ? undefined : null) : changesOf(was[k], next[k]);
    if (c !== undefined) out[k] = c;
  }
  return Object.keys(out).length ? out : undefined;
}

export async function storeSave(save: unknown): Promise<void> {
  if (serverSave) {
    const now = structuredClone(save), changes = changesOf(kept, now), n = ++sent;
    if (changes === undefined) return;
    try {
      await call("/api/save/changes", { method: "POST", body: JSON.stringify(changes), keepalive: true });
      if (n > held) { held = n; kept = now; }
      return;
    } catch { /* kept here, and sent with the next save */ }
  }
  localStorage.setItem("world.save", JSON.stringify(save));
}
