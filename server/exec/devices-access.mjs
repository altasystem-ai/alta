// Executor devices.access { state }: whether paired devices can reach this server (alta-devices-0.1 §1, RFC 0098).
//
//   on    tailscale serve --bg --https=443 http://127.0.0.1:<this server's port>   then the address is kept
//   off   the address is forgotten first, then tailscale serve --https=443 off
//
// Tailscale keeps one table for the whole machine, and it may hold what the owner put there: only the entry of port 443
// that leads to this server is ever made or taken away, `tailscale serve reset` is never run, and an entry of 443 that
// leads elsewhere refuses the plan. One open to the internet (Funnel) is refused too: devices come from the private
// network only. The proof is Tailscale's own table, read again.

import { bin } from "../lib/bins.mjs";
import { listenPort } from "../lib/mode.mjs";
import { deviceOrigin, keepAccess, originGiven, originNow } from "../devices/access.mjs";
import { runProgram } from "./proc.mjs";

const say = (en, fr) => ({ en, fr });
const TARGET = () => `http://127.0.0.1:${listenPort()}`;
const ON = () => ["serve", "--bg", "--https=443", TARGET()];
const OFF = ["serve", "--https=443", "off"];

const tailscale = (args, opts = {}) => runProgram(bin("tailscale"), args, { timeoutMs: 15_000, ...opts });
async function json(args) {
  const r = await tailscale(args);
  if (r.code !== 0) return null;
  try { return JSON.parse(r.stdout || "{}") ?? {}; } catch { return null; }
}

/** What holds port 443 of Tailscale's table: `free`, `ours` (all of it leads to this server), `public`, or `taken`. */
export function holder(table, host, target) {
  const at = `${host}:443`;
  if (table?.AllowFunnel?.[at]) return "public";
  const web = table?.Web?.[at]?.Handlers;
  if (!web) return table?.TCP?.["443"] ? "taken" : "free";
  const paths = Object.keys(web);
  return paths.length === 1 && paths[0] === "/" && web["/"]?.Proxy === target ? "ours" : "taken";
}

/** This machine on Tailscale: `{ origin, holds }`, or `{ why }` in words. */
async function look() {
  if (originGiven) return { why: say("this server was started with an address for devices", "ce serveur a démarré avec une adresse pour les appareils") };
  const s = await json(["status", "--json"]);
  if (!s) return { why: say("Tailscale is not installed or does not answer", "Tailscale n'est pas installé ou ne répond pas") };
  if (s.BackendState !== "Running") return { why: say("Tailscale is not connected", "Tailscale n'est pas connecté") };
  const host = String(s.Self?.DNSName ?? "").replace(/\.$/, "").toLowerCase(), origin = deviceOrigin(`https://${host}`);
  if (!origin || !(s.CertDomains ?? []).includes(host)) return { why: say("HTTPS certificates are off in the Tailscale network", "les certificats HTTPS sont désactivés dans le réseau Tailscale") };
  const table = await json(["serve", "status", "--json"]);
  if (!table) return { why: say("Tailscale does not say what it serves", "Tailscale ne dit pas ce qu'il sert") };
  return { origin, holds: holder(table, host, TARGET()) };
}
const WHY = {
  taken: say("Tailscale already serves something else at this address", "Tailscale sert déjà autre chose à cette adresse"),
  public: say("this address is open to the internet (Tailscale Funnel)", "cette adresse est ouverte à internet (Tailscale Funnel)"),
};
const refusal = (a, now) => now.why ?? (a.state === "on" ? WHY[now.holds] : undefined);

export default {
  id: "devices.access",
  validate(a) {
    const p = Object.keys(a ?? {}).filter(k => k !== "state").map(k => `unknown argument ${k}`);
    if (a?.state !== "on" && a?.state !== "off") p.push("state must be one of on, off");
    return p;
  },
  probe: look,
  plan(a, now) {
    const on = a.state === "on", why = refusal(a, now);
    return {
      summary: on ? "Let paired devices reach this Mac through Tailscale" : "Stop paired devices from reaching this Mac",
      title: on ? say("Let paired devices reach this Mac", "Laisser les appareils appairés joindre ce Mac") : say("Close the access of the devices", "Fermer l'accès des appareils"),
      lead: on
        ? say("Only the devices of the owner's Tailscale network can reach this Mac, and only a paired one gets an answer. Nothing is open to the internet.",
          "Seuls les appareils du réseau Tailscale du propriétaire peuvent joindre ce Mac, et seul un appareil appairé reçoit une réponse. Rien n'est ouvert à internet.")
        : say("No device reaches this Mac any more. The paired devices stay in the list.", "Plus aucun appareil ne joint ce Mac. Les appareils appairés restent dans la liste."),
      body: on
        ? say("Tailscale gives this Mac an HTTPS address in the private network, which leads to Alta OS. What Tailscale already serves elsewhere does not change.",
          "Tailscale donne à ce Mac une adresse HTTPS dans le réseau privé, qui mène à Alta OS. Ce que Tailscale sert déjà ailleurs ne change pas.")
        : say("The HTTPS address no longer leads to Alta OS. The paired devices come back when the access is opened again.",
          "L'adresse HTTPS ne mène plus à Alta OS. Les appareils appairés reviennent quand l'accès est rouvert."),
      cta: on ? say("Open the access", "Ouvrir l'accès") : say("Close the access", "Fermer l'accès"),
      undo: { how: "command", text: on ? say("To go back: Close the access, in the same place.", "Pour revenir en arrière : Fermer l'accès, au même endroit.") : say("To go back: Open the access, in the same place.", "Pour revenir en arrière : Ouvrir l'accès, au même endroit.") },
      command: ["tailscale", ...(on ? ON() : OFF)].join(" "),
      writes: [say("one address in Tailscale's settings on this Mac", "une adresse dans les réglages de Tailscale sur ce Mac")],
      ...(why ? { blocked: say(`Not possible: ${why.en}.`, `Pas possible : ${why.fr}.`) } : {}),
      ...(!why && on && now.holds === "ours" && originNow() === now.origin ? { already: true } : {}),
    };
  },
  /** @param {any} a @param {import("./proc.mjs").RunCtx} [ctx] */
  async run(a, { signal, log } = {}) {
    const now = await look(), why = refusal(a, now);
    if (a.state === "off") {
      // Closed here first, whatever Tailscale answers: no device gets an answer any more.
      if (!originGiven) keepAccess(null);
      if (why) return { ok: false, error: why.en };
      if (now.holds !== "ours") return { ok: true };
      const r = await tailscale(OFF, { signal });
      if (r.code !== 0 || (await look()).holds === "ours") return { ok: false, error: "the devices have no answer any more, but Tailscale kept the address" };
      return { ok: true };
    }
    if (why) return { ok: false, changed: false, error: why.en };
    if (now.holds === "free") {
      // Where Serve is not allowed yet, Tailscale prints a link and waits for it: stopped after 30 seconds.
      const r = await tailscale(ON(), { signal, timeoutMs: 30_000 });
      if (r.code !== 0) { log?.(r.stderrTail.at(-1) ?? "Tailscale refused"); return { ok: false, error: r.timedOut ? "Tailscale waits for Serve to be allowed in its admin page" : r.stderrTail.at(-1) ?? "Tailscale refused" }; }
    }
    const then = await look();
    if (then.holds !== "ours") return { ok: false, error: "Tailscale took the change but does not show it" };
    keepAccess(then.origin, listenPort());
    return { ok: true };
  },
};
