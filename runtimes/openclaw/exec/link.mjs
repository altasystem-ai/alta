// Repair runtime.link of OpenClaw (docs/standards/alta-runtime-0.1.md §3.7, RFC 0048): the plugin `alta-link`
// (../plugin) put in OpenClaw, or replaced by the version this adapter ships. The Gateway loads it while it runs: no
// restart, and the agents keep working. One exception: when the owner's WhatsApp messages are read or the agents have
// their groups there, the plugin has to be loaded with WhatsApp's own, so the Gateway restarts (../lib/whatsapp-reading.mjs).
//
//   openclaw plugins install <this adapter>/plugin --force --accept-capabilities
//
// `--force` confirms a plugin that does not come from ClawHub and replaces an older one. Doing it twice is doing it
// once. Proof: `runtime { id, state: "linked" }`, read from the file the plugin writes when the Gateway loads it.

import { oc, say, why } from "../lib/oc.mjs";
import { linkState, PLUGIN, pluginDir } from "../lib/link.mjs";
import { together, uses } from "../lib/whatsapp-reading.mjs";

const COMMAND = ["plugins", "install", pluginDir, "--force", "--accept-capabilities"];
/** The same as a card shows it: the folder is where Alta OS is. */
export const LOCK = ["plugins", "install", "<Alta OS>/runtimes/openclaw/plugin", "--force", "--accept-capabilities"];
const LOAD_MS = 20000;

export default {
  id: "runtime.link",
  validate(a) { return Object.keys(a ?? {}).map(k => `unknown argument ${k}`); },
  probe: async () => ({ state: linkState() }),
  plan(_a, probe) {
    const already = probe?.state === "linked";
    return {
      summary: "Link Alta to OpenClaw",
      title: say("Link Alta to OpenClaw", "Relier Alta à OpenClaw"),
      body: say(
        "A small plugin of Alta goes in OpenClaw. It tells Alta when a turn fails, when a command waits for an approval, when an automation ends and when an agent gives another one work; it holds the daily cap of messages between agents, WhatsApp messages to anyone but the owner, and keeps the notes of the agents that may remember, each in its own folder. It keeps no word of a conversation and sends nothing out of this machine.",
        "Un petit plugin d'Alta s'installe dans OpenClaw. Il dit à Alta quand un tour échoue, quand une commande attend une autorisation, quand une automatisation se termine et quand un agent confie un travail à un autre ; il applique le plafond quotidien de messages entre agents, retient les messages WhatsApp vers toute autre personne que le propriétaire, et garde les notes des agents qui ont le droit de retenir, chacun dans son dossier. Il ne garde aucun mot d'une conversation et n'envoie rien hors de cette machine."),
      command: `openclaw ${LOCK.join(" ")}${!already && uses() ? "\nopenclaw gateway restart" : ""}`,
      writes: already ? [] : [say(`OpenClaw's plugin ${PLUGIN}`, `le plugin ${PLUGIN} d'OpenClaw`)],
      ...(already ? { already: true } : {}),
      undo: { how: "command", command: `openclaw plugins uninstall ${PLUGIN} --force`, text: say("OpenClaw takes the plugin away.", "OpenClaw retire le plugin.") },
    };
  },
  /**
   * @param {any} _a
   * @param {import("../../lib/home.mjs").RunCtx} [ctx]
   */
  async run(_a, { signal, log } = {}) {
    if (linkState() === "linked") { log?.("nothing to do"); return { ok: true, changed: false }; }
    const r = await oc(COMMAND, { signal, timeout: 120000 });
    log?.(`openclaw plugins install ${PLUGIN}: ${r.ok ? "done" : `exit ${r.code}`}`);
    if (!r.ok) return { ok: false, error: why(r, "OpenClaw did not install the plugin") };
    for (const until = Date.now() + LOAD_MS; Date.now() < until && !signal?.aborted;) {
      if (linkState() === "linked") {
        const read = uses() ? await together({ signal, log }) : { ok: true };
        return read.ok ? { ok: true, changed: true } : read;
      }
      await new Promise(res => setTimeout(res, 250));
    }
    return { ok: false, error: "the plugin is installed, but the Gateway did not load it" };
  },
  async verify() { return { ok: linkState() === "linked" }; },
};
