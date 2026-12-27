// Executor connector.connect { id: "google", email?, services? }: connects the player's Google account for Gmail and
// Calendar, read only, with the Google package of Alta (modules/google-tools/alta-google, on gogcli):
//
//   alta-google connect --email <address> --json --timeout 300
//
// With `services` ("search-console" or "search-console-analytics"), the same connection also asks Search Console
// (webmasters.readonly) and Google Analytics (analytics.readonly), read only: `--search-console [--analytics]`. The
// address may then be left out (with `send` too): alta-google uses the account already connected (none connected: the card is blocked).
//
// With `services: "send"`, it also allows sending mail from the account (gmail.send, `--send`): the module email uses it
// to send a document to the one address its owner chose. The agents' MCP server still never sends.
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
import { core } from "../lib/core.mjs";

const { askedInputs } = await core("charts/plan.ts");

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

/** The flags of alta-google connect for each value of `services` (a constant argv: never a string from a step). */
const SERVICE_FLAGS = { "": [], "search-console": ["--search-console"], "search-console-analytics": ["--search-console", "--analytics"], send: ["--send"] };

/** The card of sending mail, added to the connection. */
function sendCard(probe) {
  const first = !probe?.status?.connected;
  const card = {
    summary: "Allow sending mail from the Google connection",
    title: t("Allow sending mail", "Autoriser l'envoi de mails"),
    body: first ? t("Google's page opens in the browser: the sign-in happens there, with the permission to read mail and calendar and to send mail from the account. Alta sends documents to the address chosen for them, and nowhere else. The agents' mail tools only read. The access stays on this Mac, in its Keychain.",
      "La page de Google s'ouvre dans le navigateur : la connexion se fait là, avec l'accord pour lire le courrier et l'agenda et pour envoyer des mails depuis le compte. Alta envoie des documents à l'adresse choisie pour eux, et nulle part ailleurs. Les outils de courrier des agents ne font que lire. L'accès reste sur ce Mac, dans son Trousseau.")
      : t("Google's page opens in the browser and asks to send mail from the account. Alta uses it to send documents to the address chosen for them, and nowhere else. The agents' mail tools still only read. Mail and calendar stay as they are. The access stays on this Mac, in its Keychain.",
      "La page de Google s'ouvre dans le navigateur et demande d'envoyer des mails depuis le compte. Alta s'en sert pour envoyer des documents à l'adresse choisie pour eux, et nulle part ailleurs. Les outils de courrier des agents restent en lecture seule. Le courrier et l'agenda restent comme avant. L'accès reste sur ce Mac, dans son Trousseau."),
    command: "alta-google connect --send --json",
    writes: ["the Google access of this Mac, kept in the Keychain by gog"],
    items: [{ name: t("Sending mail", "L'envoi de mails"), what: t("from the connected account, to the address chosen for each document", "depuis le compte branché, vers l'adresse choisie pour chaque document") }],
    duration: t("about 1 min", "environ 1 min"),
    reversible: true,
    undo: { how: "command", command: "alta-google disconnect", text: t("Disconnects the account on this Mac (and myaccount.google.com/permissions revokes it at Google).", "Débranche le compte sur ce Mac (et myaccount.google.com/permissions le révoque chez Google).") },
  };
  if (probe?.status?.connected && probe.status.services?.gmail_send) card.already = t("Already allowed: asking again renews the access.", "Déjà autorisé : le demander à nouveau renouvelle l'accès.");
  return card;
}

/** The card waits for the account's address: played alone (System's lists), the page shows that field from the card. */
function asksAddress(card, a, blocked) {
  card.fill = ["email"];
  card.asks = askedInputs("connector.connect", a).inputs.filter(i => i.id === "email").map(i => ({ ...i, required: true }));
  card.blocked = blocked;
}

/** What holds the card of a service back: no module, no account, no client. */
function held(card, a, probe) {
  if (!probe?.installed) {
    card.missing = { workflow: "google", text: t("The Google module is not installed yet.", "Le module Google n'est pas encore installé.") };
    card.blocked = t("Needs the Google module installed first.", "Demande d'abord le module Google installé.");
  } else if (!a.email && !probe?.status?.connected) {
    asksAddress(card, a, t("No Google account is connected on this machine yet: its address is needed.", "Aucun compte Google n'est encore branché sur cette machine : son adresse est nécessaire."));
  }
  if (probe?.installed && probe.client === false) { card.blocked = NO_CLIENT; delete card.fill; delete card.asks; }
  // The address of an account already connected is never asked: the page shows the field only when `fill` names it.
  card.fill ??= [];
  return card;
}

/** The card of a service added to the connection: Search Console (and Analytics), read only. */
function servicesCard(a, probe) {
  const analytics = a.services === "search-console-analytics";
  const card = {
    summary: analytics ? "Allow Search Console and Google Analytics, read only, on the Google connection" : "Allow Search Console, read only, on the Google connection",
    title: analytics ? t("Allow Search Console and Analytics", "Autoriser la Search Console et Analytics") : t("Allow Search Console", "Autoriser la Search Console"),
    body: analytics
      ? t("Google's page opens in the browser and asks to read the sites' Search Console figures and the Google Analytics visits. Read only: nothing is submitted to Google, nothing changes on the sites. Mail and calendar stay as they are. The access stays on this Mac, in its Keychain.",
        "La page de Google s'ouvre dans le navigateur et demande de lire les chiffres Search Console des sites et les visites Google Analytics. En lecture seule : rien n'est envoyé à Google, rien ne change sur les sites. Le courrier et l'agenda restent comme avant. L'accès reste sur ce Mac, dans son Trousseau.")
      : t("Google's page opens in the browser and asks to read the sites' Search Console figures. Read only: nothing is submitted to Google, nothing changes on the sites. Mail and calendar stay as they are. The access stays on this Mac, in its Keychain.",
        "La page de Google s'ouvre dans le navigateur et demande de lire les chiffres Search Console des sites. En lecture seule : rien n'est envoyé à Google, rien ne change sur les sites. Le courrier et l'agenda restent comme avant. L'accès reste sur ce Mac, dans son Trousseau."),
    command: `alta-google connect ${SERVICE_FLAGS[a.services].join(" ")} --json`,
    writes: ["the Google access of this Mac, kept in the Keychain by gog"],
    items: [
      { name: t("Search Console", "Search Console"), what: t("queries, pages, clicks and positions of the sites, read only", "requêtes, pages, clics et positions des sites, en lecture") },
      ...(analytics ? [{ name: t("Google Analytics", "Google Analytics"), what: t("visits by source, read only", "visites par source, en lecture") }] : []),
    ],
    duration: t("about 1 min", "environ 1 min"),
    reversible: true,
    undo: { how: "command", command: "alta-google disconnect", text: t("Disconnects the account on this Mac (and myaccount.google.com/permissions revokes it at Google).", "Débranche le compte sur ce Mac (et myaccount.google.com/permissions le révoque chez Google).") },
  };
  const has = probe?.status?.services ?? {};
  if (probe?.status?.connected && has.search_console && (!analytics || has.analytics)) card.already = t("Already allowed: asking again renews the access.", "Déjà autorisé : le demander à nouveau renouvelle l'accès.");
  return card;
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
    if (a?.services) return held(a.services === "send" ? sendCard(probe) : servicesCard(a, probe), a, probe);
    const card = {
      summary: "Connect a Google account for Gmail and Calendar, read only",
      title: t("Connect a Google account", "Brancher un compte Google"),
      body: {
        en: "Google's page opens in the browser: the sign-in and the permission to read mail and calendar happen there. The access stays on this Mac, in its Keychain. Nothing typed there passes through Alta, and this access cannot send mail.",
        fr: "La page de Google s'ouvre dans le navigateur : la connexion et l'accord pour lire le courrier et l'agenda se font là. L'accès reste sur ce Mac, dans son Trousseau. Rien de ce qui s'y tape ne passe par Alta, et cet accès ne permet pas d'envoyer de mail.",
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
    else if (!a?.email) asksAddress(card, a ?? {}, t("The address of the Google account is needed.", "L'adresse du compte Google est nécessaire."));
    return card;
  },
  async run(a, { signal, log }) {
    const p = program();
    if (!p) return { ok: false, error: "the Google module is not installed" };
    if (!a.email && !a.services) return { ok: false, error: "the account's address is missing" };
    let opened = false;
    const argv = ["connect", ...(a.email ? ["--email", a.email] : []), ...SERVICE_FLAGS[a.services ?? ""] ?? [], "--json", "--timeout", String(TIMEOUT_S)];
    const r = await runProgram(p, argv, {
      signal, timeoutMs: (TIMEOUT_S + 30) * 1000, hide: a.email ? [a.email] : [],
      onLine: l => log?.(l),
    });
    for (const line of String(r.stdout).split("\n")) {
      try { const j = JSON.parse(line); if (j?.event === "open" && !opened) { opened = true; log?.("Google's page is open in the browser"); } } catch { /* a line that is not JSON: plain output */ }
    }
    const j = lastJson(r.stdout);
    if (r.code === 0 && j?.event === "connected") {
      return { ok: true, services: Object.fromEntries(Object.entries(j.services ?? {}).map(([k, v]) => [k, v === true])) };
    }
    const why = j?.event === "error" ? (a.email ? String(j.error ?? "").split(a.email).join("•••") : String(j.error ?? "")).replace(/[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}/gi, "•••").slice(0, 200) : r.timedOut ? "Google's page was not finished in time" : "the connection did not finish";
    return { ok: false, error: why };
  },
};
