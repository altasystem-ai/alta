// Executor channel.read on WhatsApp (OpenClaw), the verb `bind { kind: "channel", provider: "whatsapp", args: { read: true,
// state: "on" | "off", except? } }`: the owner gives their main agent access to their messages, or takes it back. The plugin
// alta-link keeps them on this machine as they come on the link OpenClaw already holds (../plugin/messages.mjs); nothing
// else of WhatsApp changes: who may write to the agents, and what the agents may send, stay as they are.
//
// - `on` before the phone is linked keeps the recent past too: the phone sends it once, when it is linked. `on` later starts
//   with the messages that come from then on.
// - `except`: the discussions left aside, by the mark the plan gives them (never a number), separated by commas; "none" for
//   none; absent, as before. What was kept of them is deleted.
// - `off` deletes everything kept. The Gateway's plugin holds the file: it lets it go and deletes it, then the folder is
//   deleted from here too, and the run fails when anything is left.
//
//   probe   the owner's choice; what is kept (gateway call alta-link.whatsapp.messages { op: "status" | "chats" })
//   run     the plugin put in OpenClaw when missing (exec/link.mjs); the choice written; { op: "forget" | "erase" }; the
//           Gateway restarted when a phone is linked and the plugin does not see the connection (../lib/whatsapp-reading.mjs)

import { existsSync, rmSync } from "node:fs";
import { runtimeHome } from "../../lib/home.mjs";
import { manifest } from "../lib/manifest.mjs";
import { oc, say } from "../lib/oc.mjs";
import { jsonOut } from "../lib/whatsapp.mjs";
import { at, CHOICE, choice, choose, FOLDER, together } from "../lib/whatsapp-reading.mjs";
import { ownNumber } from "./channel-default.mjs";
import lock from "./link.mjs";

const METHOD = "alta-link.whatsapp.messages";
const MARKS = /^(none|[0-9a-f]{16}(,[0-9a-f]{16}){0,199})$/;
const home = () => runtimeHome(manifest);

/** One operation of the plugin; null when the Gateway does not answer. */
async function ask(op, signal) {
  const r = await oc(["gateway", "call", METHOD, "--admin", "--json", "--timeout", "15000", "--params", JSON.stringify({ op })], { signal, timeout: 25000 });
  const j = r.ok ? jsonOut(r.out) : null;
  return j && typeof j === "object" ? j : null;
}

const day = (s, lang) => new Intl.DateTimeFormat(lang, { dateStyle: "long" }).format(new Date(s * 1000));
const time = (s, lang) => new Intl.DateTimeFormat(lang, { dateStyle: "medium", timeStyle: "short" }).format(new Date(s * 1000));
const count = (n, lang, one, many) => `${new Intl.NumberFormat(lang).format(n)} ${n > 1 ? many : one}`;
/** What is kept, in one sentence. */
function words(s) {
  if (s?.linked && !s.connected) { const w = words({ ...s, linked: false }); return say(`${w.en} WhatsApp is not connected now, so nothing new arrives.`, `${w.fr} WhatsApp n'est pas connecté pour l'instant : rien de nouveau n'arrive.`); }
  if (!s) return say("Access is on. OpenClaw does not answer now, so what is kept is not counted.", "L'accès est actif. OpenClaw ne répond pas pour l'instant : ce qui est gardé n'est pas compté.");
  if (!s.messages) return say("Access is on. No message received yet.", "L'accès est actif. Aucun message reçu pour l'instant.");
  return say(`${count(s.messages, "en", "message", "messages")} of ${count(s.chats, "en", "discussion", "discussions")}, since ${day(s.oldest, "en")}. The latest: ${time(s.newest, "en")}.`,
    `${count(s.messages, "fr", "message", "messages")} de ${count(s.chats, "fr", "discussion", "discussions")}, depuis le ${day(s.oldest, "fr")}. Le dernier : ${time(s.newest, "fr")}.`);
}

export default {
  id: "channel.read",
  validate(a) {
    const p = Object.keys(a ?? {}).filter(k => !["channel", "read", "state", "except"].includes(k)).map(k => `unknown argument ${k}`);
    if (a?.channel !== "whatsapp") p.push("channel: whatsapp (the only one whose messages are kept here)");
    if (!["on", "off"].includes(a?.state)) p.push("state: on or off");
    if (a?.except !== undefined && (typeof a.except !== "string" || !MARKS.test(a.except) || a.state !== "on")) p.push("except: the marks of discussions, separated by commas, or none (with state: on)");
    return p;
  },
  async probe(a) {
    const c = choice(), plugin = (await lock.probe()).state === "linked";
    if (!c.on) return { on: false, plugin, left: existsSync(at(FOLDER)) };
    const status = plugin ? await ask("status") : null, chats = status && a.state === "on" ? await ask("chats") : null;
    // A connection the plugin does not see is only worth a word when a phone is linked.
    if (status && !status.connected && a.state === "on") status.linked = !!(await ownNumber());
    return { on: true, plugin, except: c.except, status, chats: chats?.chats ?? [], aside: chats?.aside ?? [] };
  },
  plan(a, probe) {
    const on = probe?.on === true;
    if (a.state === "off") return {
      summary: "Stop reading WhatsApp messages and delete the copies",
      title: say("Stop access and delete the copied messages", "Couper l'accès et effacer les messages copiés"),
      cta: say("Delete", "Effacer"),
      lead: say("The messages kept on this machine are deleted, and no new one is kept. WhatsApp and the phone lose nothing.", "Les messages gardés sur cette machine sont effacés, et plus aucun n'est gardé. WhatsApp et le téléphone ne perdent rien."),
      items: [{ name: say("The copied messages", "Les messages copiés"), what: say("deleted from this machine", "effacés de cette machine") }],
      command: `openclaw gateway call ${METHOD} --admin --params {"op":"erase"}`,
      writes: [`${home().shown}/alta/${FOLDER}/`, `${home().shown}/alta/${CHOICE}`],
      ...(!on && !probe?.left ? { already: true } : {}),
      undo: { how: "none", text: say("What is deleted does not come back. Access can be given again: it starts with the messages that come from then on.", "Ce qui est effacé ne revient pas. L'accès peut être redonné : il commence alors aux nouveaux messages.") },
    };
    const same = a.except === undefined || (a.except === "none" ? "" : a.except.split(",").sort().join(",")) === [...(probe?.except ?? [])].sort().join(",");
    return {
      summary: "Give the main agent access to the WhatsApp messages",
      title: say("Give access to the messages", "Donner accès aux messages"),
      lead: on ? words(probe.status) : say("The main agent reads the discussions to say who waits for an answer and what to do. It answers nobody.", "L'agent principal lit les discussions pour dire à qui répondre et quoi faire. Il ne répond à personne."),
      body: say("The messages are kept on this machine as they arrive, for the main agent alone. WhatsApp has no read-only link: it is Alta that holds back whatever an agent would send to these people. No discussion is marked as read. View-once messages are never kept, and a message deleted in WhatsApp is deleted here. When this agent answers, the messages it reads go to the model it uses.",
        "Les messages sont gardés sur cette machine à mesure qu'ils arrivent, pour l'agent principal seul. WhatsApp n'a pas de lien en lecture seule : c'est Alta qui retient tout ce qu'un agent enverrait à ces personnes. Aucune discussion n'est marquée comme lue. Les messages à vue unique ne sont jamais gardés, et un message supprimé dans WhatsApp est supprimé ici. Quand cet agent répond, les messages qu'il lit vont au modèle qu'il utilise."),
      items: (probe?.chats ?? []).map(c => ({ id: c.id, name: c.chat, ...(c.group ? { what: say("a group", "un groupe") } : {}) })),
      kept: (probe?.aside ?? []).map(c => ({ id: c.id, name: c.chat, what: say("left aside", "laissée de côté") })),
      command: `openclaw ${["plugins", "install", "<Alta OS>/runtimes/openclaw/plugin", "--force", "--accept-capabilities"].join(" ")}\nopenclaw gateway restart   (only when a phone is already linked and its connection cannot be read)`,
      writes: [`${home().shown}/alta/${CHOICE}`, `${home().shown}/alta/${FOLDER}/`],
      ...(on && probe.plugin && same && !(probe.status?.linked && !probe.status.connected) ? { already: true } : {}),
      undo: { how: "none", text: say("Stopping access deletes the messages kept.", "Couper l'accès efface les messages gardés.") },
    };
  },
  /**
   * @param {any} a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async run(a, { signal, log } = {}) {
    if (a.state === "off") {
      choose({ on: false, except: [] });
      await ask("erase", signal);
      rmSync(at(FOLDER), { recursive: true, force: true });
      if (existsSync(at(FOLDER))) return { ok: false, error: "the copied messages could not be deleted" };
      log?.("the copied messages are deleted");
      return { ok: true };
    }
    const held = await lock.run({}, { signal, log });
    if (!held.ok) return held;
    const before = choice();
    const except = a.except === undefined ? before.except : a.except === "none" ? [] : a.except.split(",");
    choose({ on: true, except });
    log?.("access given");
    if (before.on && except.some(x => !before.except.includes(x)) && !(await ask("forget", signal))) return { ok: false, error: "the discussions left aside are not deleted yet: OpenClaw did not answer" };
    // Not linked yet: the QR code restarts it when it is time (../lib/whatsapp.mjs).
    if (!(await ask("status", signal))?.connected && await ownNumber(signal)) return together({ signal, log });
    return { ok: true };
  },
  async verify(a) {
    const c = choice();
    return { ok: a.state === "off" ? !c.on && !existsSync(at(FOLDER)) : c.on && (await lock.verify()).ok };
  },
};
