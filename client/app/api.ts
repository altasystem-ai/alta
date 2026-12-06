// Talks to the local server (server/server.mjs). The token comes once in the address (?t=...), is kept for this tab
// only and removed from the address bar. Without a server (vite dev, a static copy) the game falls back to the demo
// state and keeps its save in this browser.

const KEY = "world.token";
const query = new URLSearchParams(location.search);
const fromUrl = query.get("t");
if (fromUrl) {
  sessionStorage.setItem(KEY, fromUrl);
  query.delete("t");
  history.replaceState(null, "", location.pathname + (query.size ? "?" + query.toString() : ""));
}
export const token = () => sessionStorage.getItem(KEY) ?? "";

export async function call(path: string, init: RequestInit = {}): Promise<any> {
  const r = await fetch(path, { ...init, headers: { "X-World-Token": token(), "Content-Type": "application/json", ...(init.headers ?? {}) } });
  const body = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(body.error ?? `${path}: ${r.status}`), { status: r.status, body });
  return body;
}

export const fetchWorld = () => call("/api/world").catch(() => null);
// `fresh`: the server runs its read-only checks again now ("Check again" after a sign-in).
export const fetchGame = (fresh = false) => call(fresh ? "/api/game?fresh=1" : "/api/game").catch(() => null);
export const askAgent = (agent: string, text: string) => call("/api/ask", { method: "POST", body: JSON.stringify({ agent, text }) });

let serverSave = true;
export async function loadSave(): Promise<any> {
  try { return await call("/api/save"); } catch {
    serverSave = false;
    try { return JSON.parse(localStorage.getItem("world.save") ?? "{}"); } catch { return {}; }
  }
}

export async function storeSave(save: unknown): Promise<void> {
  if (serverSave) {
    try { await call("/api/save", { method: "POST", body: JSON.stringify(save), keepalive: true }); return; } catch { serverSave = false; }
  }
  localStorage.setItem("world.save", JSON.stringify(save));
}
