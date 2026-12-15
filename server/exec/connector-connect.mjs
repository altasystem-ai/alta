// Executor connector.connect { id: "google", email }: connects the player's Google account for Gmail and Calendar,
// read only, with the Google package of Alta (modules/google-tools/alta-google, on gogcli):
//
//   alta-google connect --email <address> --json --timeout 300
//
// gog opens Google's consent page in the player's browser (secret way `tool`: Alta sees no password, no code and
// no token); the refresh token goes to the macOS Keychain, kept by gog. The address is an argument (it names the
// account, it opens nothing); it is never logged and never returned to the page. The plan reads
// `alta-google status --json` (read only) to say whether an account is already there, without saying which.
// Needs the module google (`installs: { workflow: "google" }`). Undo: `alta-google disconnect`. Proof: `account`.
//
// Google's sign-in needs an OAuth client (a Desktop client of Google Cloud). alta-google gives gog one when gog has
// none: $ALTA_GOOGLE_CLIENT, <config>/client.json, config/client.json of the package, else a download. The probe looks,
// read only, at `gog auth credentials list --json` and those files (never the download): when gog positively has no
// client and no file is there, the card is blocked in plain words, so "Do it" is greyed before the player types an
// address, instead of failing after.

import { readFileSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import { bin } from "../lib/bins.mjs";
import { HOME } from "../lib/paths.mjs";
import { argsProblems } from "./args.mjs";
import { lastJson, runProgram } from "./proc.mjs";

const t = (en, fr) => ({ en, fr });
const TIMEOUT_S = 300;

export function program() { const p = bin("alta-google"); return p.includes("/") ? p : null; }

export async function googleStatus(path) {
  const r = await runProgram(path, ["status", "--json"], { timeoutMs: 60_000 });
  const j = lastJson(r.stdout);
  if (!j || typeof j !== "object") return null;
  // Only what Alta may know: connected or not, the state word, which services. Never the address.
  return { connected: !!j.connected, state: String(j.state ?? "unknown").slice(0, 20), services: Object.fromEntries(Object.entries(j.services ?? {}).map(([k, v]) => [k, v === true])) };
}

/** A Desktop client JSON ({ installed: {...} }) at this path. */
function clientFile(p) {
  if (!p) return false;
  try { const d = JSON.parse(readFileSync(p, "utf8")); return !!d && typeof d.installed === "object" && d.installed !== null; } catch { return false; }
}

/**
 * Whether Google's sign-in has an OAuth client to use: true (gog has one, or a client file is there), false (gog has
 * none and no file is there), null (cannot tell: gog is not installed, or did not answer). Read only.
 */
export async function oauthClient(altaGoogle) {
  const conf = join(process.env.XDG_CONFIG_HOME || join(HOME, ".config"), "alta", "google", "client.json");
  let pkg = null;
  try { pkg = join(dirname(realpathSync(altaGoogle)), "config", "client.json"); } catch { /* no program to resolve: no package file */ }
  if ([process.env.ALTA_GOOGLE_CLIENT, conf, pkg].some(clientFile)) return true;
  const gog = bin("gog");
  if (!gog.includes("/")) return null;
  const r = await runProgram(gog, ["auth", "credentials", "list", "--json"], { timeoutMs: 20_000 });
  const j = lastJson(r.stdout);
  if (!j || typeof j !== "object") return null;
  return Array.isArray(j.clients) && j.clients.length > 0;
}

export const NO_CLIENT = t("Google sign-in is not ready in this version yet.", "La connexion Google n'est pas encore prête dans cette version.");

export default {
  id: "connector.connect",
  validate(a) { return argsProblems("connector.connect", a); },
  async probe() {
    const p = program();
    return { installed: !!p, status: p ? await googleStatus(p) : null, client: p ? await oauthClient(p) : null };
  },
  plan(a, probe) {
    const card = {
      summary: "Connect a Google account for Gmail and Calendar, read only",
      title: t("Connect a Google account", "Brancher un compte Google"),
      body: {
        en: "Google's page opens in the browser: the sign-in and the permission to read mail and calendar happen there. The access stays on this Mac, in its Keychain. Nothing typed there passes through Alta, and Alta never sends mail.",
        fr: "La page de Google s'ouvre dans le navigateur : la connexion et l'accord pour lire le courrier et l'agenda se font là. L'accès reste sur ce Mac, dans son Trousseau. Rien de ce qui s'y tape ne passe par Alta, et Alta n'envoie jamais de courrier.",
      },
      command: "alta-google connect --email <address> --json",
      writes: ["the Google access of this Mac, kept in the Keychain by gog"],
      items: [{ name: t("The Google account", "Le compte Google"), what: t("mail and calendar, read only", "courrier et agenda, en lecture") }],
      duration: t("about 1 min", "environ 1 min"),
      reversible: true,
      undo: { how: "command", command: "alta-google disconnect", text: t("Disconnects the account on this Mac (and myaccount.google.com/permissions revokes it at Google).", "Débranche le compte sur ce Mac (et myaccount.google.com/permissions le révoque chez Google).") },
    };
    if (probe?.status?.connected) card.already = t("A Google account is already connected: connecting again replaces it.", "Un compte Google est déjà branché : le brancher à nouveau le remplace.");
    if (!probe?.installed) card.missing = { workflow: "google", text: t("The Google module is not installed yet.", "Le module Google n'est pas encore installé.") };
    if (!probe?.installed) card.blocked = t("Needs the Google module installed first.", "Demande d'abord le module Google installé.");
    else if (probe.client === false) card.blocked = NO_CLIENT;
    return card;
  },
  async run(a, { signal, log }) {
    const p = program();
    if (!p) return { ok: false, error: "the Google module is not installed" };
    let opened = false;
    const r = await runProgram(p, ["connect", "--email", a.email, "--json", "--timeout", String(TIMEOUT_S)], {
      signal, timeoutMs: (TIMEOUT_S + 30) * 1000, hide: [a.email],
      onLine: l => log?.(l),
    });
    for (const line of String(r.stdout).split("\n")) {
      try { const j = JSON.parse(line); if (j?.event === "open" && !opened) { opened = true; log?.("Google's page is open in the browser"); } } catch { /* a line that is not JSON: plain output */ }
    }
    const j = lastJson(r.stdout);
    if (r.code === 0 && j?.event === "connected") {
      return { ok: true, services: Object.fromEntries(Object.entries(j.services ?? {}).map(([k, v]) => [k, v === true])) };
    }
    const why = j?.event === "error" ? String(j.error ?? "").split(a.email).join("•••").slice(0, 200) : r.timedOut ? "Google's page was not finished in time" : "the connection did not finish";
    return { ok: false, error: why };
  },
};
