// channel { id, state? }: a chat channel of OpenClaw has an account. Read only, OpenClaw 2026.12.2:
//   configured (default)  `openclaw channels list --json` → `chat.<id>.accounts` is not empty (shape read on the
//                         owner's Mac; the command reads the local inventory, without contacting the Gateway)
//                         and it answers, `openclaw channels status --channel <id> --probe --json` (lib/linked.mjs):
//                         WhatsApp linked, a bot's token accepted by its service; an account left without a
//                         WhatsApp Web session, or a token well formed and false, does not count; WhatsApp open to
//                         others than its owner (`config get channels.whatsapp`, lib/whatsapp.mjs openTo) fails
//                         and it runs (lib/running.mjs): one that gave up after an outage, or that somebody stopped, is
//                         still linked or its token still good, and fails with the reason "stopped"; while its service
//                         cannot be reached, or while it tries again by itself, it is unverifiable
//   live: true            and it answers now: a bot's token accepted, a WhatsApp session connected; one that cannot be
//                         told, or a session that is not connected right now, is unverifiable
//   paired                configured, and `openclaw pairing list <id> --json` → `requests` is empty (no sender waits)
// `channels list` runs once for every channel check of a round (cached 5 s). The result never carries an account id, a
// sender or a code. With `group` (a space's channel group, its runtime name `<space>--<talk id>`, RFC 0020 §8), the
// bot's account must be there and the adapter's own map (exec/channel-group.mjs, alta-groups.json) must hold the group
// with its chat id: the group the owner created and added the bot to; with `agent`, that agent's route (its topic, or the
// whole group). `agent` with no `group`: a topic, a group or a channel of the service goes to that agent. The chat id never goes in the result. Note: OpenClaw says `pairing list` may prune expired requests while it lists (docs/cli/pairing.md).

import { ask } from "../lib/oc.mjs";
import { groupMap, routedInMap } from "../exec/channel-group.mjs";
import { STATUS, linkedOf, liveOf, selfOf, whyNot } from "../lib/linked.mjs";
import { comingBack, reachable, stopsOf } from "../lib/running.mjs";
import { lockState } from "../lib/link.mjs";
import { openTo } from "../lib/whatsapp.mjs";

/** Why a channel does not run, in the detail (lib/running.mjs stopOf). */
const STOPPED = {
  stopped: "stopped after it lost its connection, and does not try again by itself",
  paused: "is stopped in OpenClaw",
  conflict: "stopped: another session took its place",
  "signed-out": "is signed out: it has to be connected again",
};
const ID = /^[a-z][a-z0-9-]{0,31}$/;
let memo = { at: 0, p: null };
async function inventory(openclaw) {
  if (memo.p && Date.now() - memo.at < 5000) return memo.p;
  memo = { at: Date.now(), p: ask(openclaw, ["channels", "list", "--json"], 20000).then(r => { try { return r.ok ? JSON.parse(r.out) : null; } catch { return null; } }) };
  return memo.p;
}
/** Tests reset the cache between two states of the fake. */
export const forget = () => { memo = { at: 0, p: null }; };

/** Does a topic, a group or a channel of this service go to the agent? null when OpenClaw did not answer. */
async function placeOf(openclaw, id, agent) {
  const read = async path => {
    const r = await ask(openclaw, ["config", "get", path, "--json"], 20000);
    try { const j = JSON.parse(r.out); return { v: j?.ok === false ? undefined : j }; } catch { return null; }
  };
  const bindings = await read("bindings");
  if (!bindings) return null;
  if (Array.isArray(bindings.v) && bindings.v.some(b => b?.agentId === agent && b.match?.channel === id && b.match.peer?.id)) return true;
  if (id !== "telegram") return false;
  const groups = await read("channels.telegram.groups");
  return groups && Object.values(groups.v ?? {}).some(g => Object.values(g?.topics ?? {}).some(x => x?.agentId === agent));
}

export default async function channel(k, env, via = "") {
  const id = String(k.id ?? "");
  if (!ID.test(id)) return { status: "unverifiable", detail: "channel check needs a channel id" };
  const state = k.state ?? "configured";
  if (state !== "configured" && state !== "paired" && state !== "default") return { status: "unverifiable", detail: `channel: unknown state ${String(state)}` };
  // RFC 0041: OpenClaw's default destination (cron.delivery) is this channel, to a recipient (Alta's own record of who
  // is paired is the server's, never read here: the address is not said in the detail).
  if (state === "default") {
    const r = await ask(env.openclaw, ["config", "get", "cron.delivery", "--json"], 20000);
    if (r.busy) return { status: "unverifiable", detail: `openclaw config get cron.delivery did not answer${via}` };
    let d = null;
    try { d = JSON.parse(r.out); } catch { /* not JSON */ }
    if (d?.ok === false) return { status: "fail", detail: `OpenClaw has no default destination yet: automatic messages do not go to ${id}${via}` };
    if (!d || typeof d !== "object") return { status: "unverifiable", detail: `openclaw config get cron.delivery did not answer${via}` };
    if (d.channel !== id || typeof d.to !== "string" || !d.to) return { status: "fail", detail: `OpenClaw sends its automatic messages ${typeof d.channel === "string" ? `to ${d.channel}` : "nowhere set"}, not to ${id}${via}` };
    // WhatsApp's own destination is the number linked now, never another one (exec/channel-default.mjs).
    if (id === "whatsapp") {
      const st = await ask(env.openclaw, ["channels", "status", "--channel", id, "--json"], 30000);
      let own = null;
      try { own = selfOf(JSON.parse(st.out)); } catch { /* not JSON: not read */ }
      if (!own) return { status: "unverifiable", detail: `openclaw channels status did not say which number WhatsApp is linked to${via}` };
      if (own !== d.to) return { status: "fail", detail: `OpenClaw sends its automatic messages to another number than the one linked${via}` };
    }
    return { status: "pass", detail: `OpenClaw sends its automatic messages to ${id}${via}` };
  }
  const j = await inventory(env.openclaw);
  if (!j || typeof j.chat !== "object") return { status: "unverifiable", detail: `openclaw channels list did not answer${via}` };
  const n = Array.isArray(j.chat[id]?.accounts) ? j.chat[id].accounts.length : 0;
  if (!n) return { status: "fail", detail: `${id} has no account in OpenClaw yet${via}` };
  // An account in the config is not a channel that answers: WhatsApp must be linked, a bot's token accepted by its
  // service (lib/linked.mjs). A channel whose status does not say (a plugin that has no probe) counts by its account.
  const r = await ask(env.openclaw, STATUS(id), 30000);
  let answers = null, why = null, live = null, st = null;
  try { st = r.ok ? JSON.parse(r.out) : null; answers = linkedOf(st, id); why = whyNot(st, id); live = liveOf(st, id); } catch { /* not JSON: not read */ }
  if (id === "whatsapp") {
    if (answers === null) return { status: "unverifiable", detail: `openclaw channels status did not say whether WhatsApp is linked${via}` };
    if (!answers) return { status: "fail", detail: `whatsapp is not linked yet (no QR code scanned)${via}` };
    // Linked to the owner's own number: open to others, their contacts get pairing codes or answers (lib/whatsapp.mjs).
    const c = await ask(env.openclaw, ["config", "get", "channels.whatsapp", "--json"], 20000);
    let open;
    try { const j = JSON.parse(c.out); open = openTo(j?.ok === false ? null : j); } catch { return { status: "unverifiable", detail: `openclaw config get channels.whatsapp did not answer${via}` }; }
    if (open) return { status: "fail", detail: `whatsapp is open to ${open === "groups" ? "the groups of the number" : "whoever writes to the number"}, not to its owner alone${via}` };
    // What an agent starts by itself is held by Alta's plugin (plugin/outbound.mjs). Its version is not
    // this check's matter: a plugin due for an update is the check `runtime { state: "linked" }`'s, and the channel works.
    const lock = lockState();
    if (lock === "unknown") return { status: "unverifiable", detail: `whatsapp: Alta's plugin, which keeps the agents from writing to other people, is not running or does not say so${via}` };
    if (lock === "absent") return { status: "fail", detail: `whatsapp: Alta's plugin, which keeps the agents from writing to other people, is not in OpenClaw${via}` };
  } else {
    if (answers === null && id === "telegram") return { status: "unverifiable", detail: `openclaw channels status did not say whether ${id} accepts the token${via}` };
    if (answers === 0 && why === "unreachable") return { status: "unverifiable", detail: `${id} could not be reached from this machine: its token is not checked${via}` };
    if (answers === 0) return { status: "fail", detail: `${id} does not accept the token OpenClaw holds${via}` };
  }
  // Set up, and no message comes in: it stopped. What starts it again waits for its service to be there.
  const stops = stopsOf(st, id), accounts = st?.channelAccounts?.[id]?.length ?? 0;
  if (stops.length && stops.length === accounts) {
    if (!(await reachable(id))) return { status: "unverifiable", detail: `${id} stopped, and its service cannot be reached from this machine${via}` };
    return { status: "fail", ...(stops[0].why === "signed-out" ? {} : { reason: "stopped" }), detail: `${id} ${STOPPED[stops[0].why]}${via}` };
  }
  if (comingBack(st, id)) return { status: "unverifiable", detail: `${id} lost its connection and tries again by itself${via}` };
  if (k.live === true && !live) return { status: "unverifiable", detail: `${id} is set in OpenClaw, but it did not say whether it answers now${via}` };
  if (k.group !== undefined) {
    if (typeof k.group !== "string" || !/^[a-z][a-z0-9-]{0,63}$/.test(k.group)) return { status: "unverifiable", detail: "channel: group is a runtime name" };
    const g = groupMap()[k.group];
    if (!g || typeof g.chat !== "string") return { status: "fail", detail: `${id}: the group ${k.group} is not found yet (the bot is in no new group)${via}` };
    if (k.agent !== undefined) {
      if (typeof k.agent !== "string" || !/^[a-z][a-z0-9-]{0,63}$/.test(k.agent)) return { status: "unverifiable", detail: "channel: agent is a runtime name" };
      if (!routedInMap(g, k.agent)) return { status: "fail", detail: `${id}: the group ${k.group} does not go to ${k.agent} yet${via}` };
    }
    if (state === "configured") return { status: "pass", detail: `${id}: the group ${k.group} is routed in OpenClaw${via}` };
  }
  // A place of its own (RFC 0087): a topic, a group or a channel whose messages go to this agent.
  if (k.agent !== undefined && k.group === undefined) {
    if (typeof k.agent !== "string" || !/^[a-z][a-z0-9-]{0,63}$/.test(k.agent)) return { status: "unverifiable", detail: "channel: agent is a runtime name" };
    const has = await placeOf(env.openclaw, id, k.agent);
    if (has === null) return { status: "unverifiable", detail: `openclaw config get did not answer${via}` };
    return has ? { status: "pass", detail: `${id}: ${k.agent} has its own place${via}` } : { status: "fail", detail: `${id}: nothing goes to ${k.agent} yet, what is written there goes to the main agent${via}` };
  }
  if (state === "configured") return { status: "pass", detail: `${id} is connected to OpenClaw${via}` };
  const p = await ask(env.openclaw, ["pairing", "list", id, "--json"], 20000);
  let requests = null;
  try { requests = p.ok ? JSON.parse(p.out).requests : null; } catch { /* not JSON: no requests read */ }
  if (!Array.isArray(requests)) return { status: "unverifiable", detail: `openclaw pairing list did not answer${via}` };
  return requests.length
    ? { status: "fail", detail: `${id}: a pairing request still waits for approval${via}` }
    : { status: "pass", detail: `${id} is connected and no pairing request waits${via}` };
}
