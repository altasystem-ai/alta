// The Mac app's updates as the server serves them (GET /api/update, server/routes/update.mjs), and what the left bar
// says of them. The server decides everything; the page shows the state and sends the presses.
import type { Key } from "../i18n/strings";

export type UpdateState = "off" | "idle" | "checking" | "available" | "downloading" | "preparing" | "ready" | "installing" | "error";
export interface Update {
  state: UpdateState; current: string; releases: string; checkedAt: string | null;
  latest: { version: string; url: string; size: number } | null;
  progress: { received: number; total: number } | null;
  error: { code: string; message: string } | null;
  canInstall: boolean; installProblem: string | null;
}

/** The server's state, or null without a server (the demo), when the route is not there, or when it is off. */
export async function readUpdate(token: string | undefined, f: typeof fetch = fetch): Promise<Update | null> {
  if (!token) return null;
  try {
    const r = await f("/api/update", { headers: { "X-Alta-Token": token } });
    if (!r.ok) return null;
    const u = (await r.json()) as Update;
    return u && typeof u.state === "string" && u.state !== "off" ? u : null;
  } catch { return null; }
}

/** A press: check, download or install; the state that follows, or null when the server refused. */
export async function pressUpdate(token: string, what: "check" | "download" | "install", f: typeof fetch = fetch): Promise<Update | null> {
  try {
    const r = await f(`/api/update/${what}`, { method: "POST", headers: { "X-Alta-Token": token, "Content-Type": "application/json" }, body: "{}" });
    return r.ok ? ((await r.json()) as Update) : null;
  } catch { return null; }
}

/** How often the page reads the state: often while something moves, rarely otherwise (milliseconds). */
export const pollEvery = (u: Update | null) =>
  u && ["checking", "downloading", "preparing", "installing"].includes(u.state) ? 1000 : 60_000;

/** The share downloaded, 0 to 100. */
export const percent = (u: Update) => (u.progress && u.progress.total > 0 ? Math.min(100, Math.floor((u.progress.received / u.progress.total) * 100)) : 0);

/** Megabytes, rounded. */
export const mb = (bytes: number) => String(Math.round(bytes / 1_000_000));

const ERRORS: Record<string, Key> = {
  network: "update.error.network", "rate-limited": "update.error.network", size: "update.error.file", digest: "update.error.file",
  unpack: "update.error.file", verify: "update.error.verify", "no-quit": "update.error.quit",
};
/** The words of a failure. */
export const errorKey = (code: string | undefined): Key => ERRORS[code ?? ""] ?? "update.error.other";

const PROBLEMS: Record<string, Key> = {
  "read-only": "update.problem.readOnly", translocated: "update.problem.translocated", "not-in-app": "update.problem.other", "no-app": "update.problem.other",
};
/** Why the app cannot be replaced in place, in words. */
export const problemKey = (code: string | null): Key => PROBLEMS[code ?? ""] ?? "update.problem.other";
