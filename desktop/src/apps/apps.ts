// The apps for Alta OS of this server (GET /api/apps, rfcs/0017), and the messages between Alta OS's page and an app's
// page shown in its frame (`{ alta: "app/0.1", type, … }`, same origin only, a closed list).
import type { Lang } from "../i18n/strings";

export interface AppText { en: string; fr: string }
export interface AppNav { id: string; label: AppText; path: string }
export interface App { id: string; name: AppText; summary: AppText; version: string; nav: AppNav[]; register: "impersonal" | "familiar"; docs?: string; icon?: string; href: string }

/** The apps the server serves; none without a server (the demo) or when it answers otherwise. */
export async function loadApps(token: string | undefined, f: typeof fetch = fetch): Promise<App[]> {
  if (!token) return [];
  try {
    const r = await f("/api/apps", { headers: { "X-Alta-Token": token } });
    if (!r.ok) return [];
    const body = (await r.json()) as { apps?: App[] };
    return Array.isArray(body.apps) ? body.apps : [];
  } catch { return []; }
}

/** The address of an app's frame: its page, with the token, the language and the look, then the nav entry's hash. */
export function frameSrc(app: App, o: { token?: string; lang: Lang; theme: "light" | "dark"; nav?: string }): string {
  const entry = app.nav.find(n => n.id === o.nav) ?? app.nav[0];
  const q = new URLSearchParams();
  if (o.token) q.set("t", o.token);
  q.set("lang", o.lang);
  q.set("theme", o.theme);
  const hash = entry && entry.path !== "#" ? entry.path : "";
  return `${app.href}?${q}${hash}`;
}

export const PROTOCOL = "app/0.1";
/** A page of Alta OS an app may ask to open, and where in it (`at`, as in Alta OS's addresses). */
export type OpenPage = "setup" | "system" | "flows";
export type FromApp = { type: "open"; page: OpenPage; at?: string } | { type: "nav"; id: string };

/** A message an app's frame sent, when it is one of the closed list; undefined otherwise. */
export function readMessage(data: unknown): FromApp | undefined {
  if (!data || typeof data !== "object") return undefined;
  const d = data as Record<string, unknown>;
  if (d.alta !== PROTOCOL) return undefined;
  if (d.type === "open" && (d.page === "setup" || d.page === "system" || d.page === "flows")) {
    if (d.at !== undefined && (typeof d.at !== "string" || !/^[A-Za-z0-9%._@-]{1,64}(\/[A-Za-z0-9%._@-]{1,200}){0,4}$/.test(d.at))) return undefined;
    return { type: "open", page: d.page, ...(typeof d.at === "string" ? { at: d.at } : {}) };
  }
  if (d.type === "nav" && typeof d.id === "string" && /^[a-z][a-z0-9-]{0,31}$/.test(d.id)) return { type: "nav", id: d.id };
  return undefined;
}

/** The hash Alta OS opens for an app's `open`. */
export const openHash = (m: Extract<FromApp, { type: "open" }>) => `#${m.page}${m.at ? `/${m.at}` : ""}`;

/** A message from Alta OS to an app's frame. */
export const toApp = (m: { type: "theme"; theme: "light" | "dark" } | { type: "lang"; lang: Lang }) => ({ alta: PROTOCOL, ...m });
