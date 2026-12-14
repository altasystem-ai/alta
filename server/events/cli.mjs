#!/usr/bin/env node
// alta-event: say and read the events of this machine (docs/standards/alta-event-0.1.md §5).
//
//   alta-event emit <name> [key=value ...] [--source <name>] [--id <id>] [--space <id>]
//                                   say an event: a name of the catalog (alta-event names), custom.<name>, or
//                                   chart.<chart id>.<name> for an event an installed chart declares. A value
//                                   that reads as a number, true or false is one; anything else is a text. The event
//                                   is kept in the journal and given to Inngest where it is installed (waited for a
//                                   few seconds; kept for later when Inngest does not answer). `--space`: the space it
//                                   happened in (RFC 0020 §7), else ALTA_SPACE of the environment, else none.
//   alta-event list [name] [-n 20] [--space <id>] [--json]   the latest events of the journal (a name, or the start
//                                   of one: `agent`; `--space`: of one space only)
//   alta-event names                the catalog, then the events of the charts installed here: each name and its facts
//   alta-event flush                give Inngest the events it has not taken yet
//   alta-event mcp [--source <name>]   serve the events tools for agents over MCP, on stdio (server/events/mcp.mjs)
// Never give a secret, a password or the words of a message as a value: an event is read by every listener.

import { declaredEvents, E, emit, eventsHome, flush, recent, toInngest } from "./emit.mjs";

const args = process.argv.slice(2);
const take = flag => { const i = args.indexOf(flag); return i >= 0 ? args.splice(i, 2)[1] : undefined; };
const json = (() => { const i = args.indexOf("--json"); if (i < 0) return false; args.splice(i, 1); return true; })();
const source = take("--source") ?? "cli";
const id = take("--id");
const space = take("--space");
const n = Number(take("-n") ?? 20);
const [cmd, ...rest] = args;
process.stdout.on("error", e => { if (e.code === "EPIPE") process.exit(0); throw e; });
const out = s => process.stdout.write(s + "\n");
const fail = (s, code = 1) => { process.stderr.write(s + "\n"); process.exit(code); };
const value = v => (/^-?(0|[1-9][0-9]{0,14})(\.[0-9]{1,6})?$/.test(v) ? Number(v) : v === "true" ? true : v === "false" ? false : v);
const line = e => `${e.at}  ${e.name.padEnd(20)} ${Object.entries(e.data).map(([k, v]) => `${k}=${v}`).join(" ")}  (${e.source})`;

switch (cmd) {
  case "emit": {
    const [name, ...pairs] = rest;
    if (!name) fail("emit <name> [key=value ...]", 2);
    const data = {};
    for (const p of pairs) {
      const i = p.indexOf("=");
      if (i < 1) fail(`${p}: write key=value`, 2);
      data[p.slice(0, i)] = value(p.slice(i + 1));
    }
    const said = space ?? (process.env.ALTA_SPACE || undefined);
    const r = emit(name, data, { source, ...(id ? { id } : {}), ...(said ? { space: said } : {}) });
    if (!r.ok) fail(r.problems.join("\n"));
    const sent = toInngest() ? await flush() : null;
    out(json ? JSON.stringify(r.event) : `${line(r.event)}\n  ${r.event.id}${sent ? (sent.left ? "  kept for Inngest (it does not answer now)" : "  given to Inngest") : ""}`);
    break;
  }
  case "list": {
    const events = recent({ name: rest[0], space, limit: Number.isFinite(n) ? n : 20 });
    if (json) out(JSON.stringify(events));
    else if (!events.length) out(`no event yet in ${eventsHome()}`);
    else for (const e of events) out(line(e));
    break;
  }
  case "names": {
    const charts = declaredEvents();
    if (json) { out(JSON.stringify({ ...E.EVENTS, ...charts })); break; }
    for (const [name, k] of Object.entries({ ...E.EVENTS, ...charts })) out(`${name.padEnd(20)} ${k.title.en}\n${" ".repeat(21)}${k.needs.join(", ")}${k.may.length ? `  [${k.may.join(", ")}]` : ""}`);
    out(`${"custom.<name>".padEnd(20)} an event of the owner's own programs, with the facts they give`);
    break;
  }
  case "flush": {
    const r = toInngest() ? await flush() : null;
    out(r ? `${r.sent} given to Inngest, ${r.left} waiting` : "Inngest is not installed on this machine: the events stay in the journal");
    break;
  }
  case "mcp": {
    // The same tools for an agent, over MCP on stdio (mcp.mjs): what a runtime starts as the server `alta`.
    const { createServer, serveStdio } = await import("../lib/mcp.mjs");
    const { eventsProfile } = await import("./mcp.mjs");
    await serveStdio(createServer(eventsProfile(source !== "cli" && E.EVENT_SOURCE.test(source) ? { source } : {})));
    break;
  }
  default:
    out("alta-event emit | list | names | flush | mcp  (see the head of server/events/cli.mjs)");
    process.exit(cmd ? 2 : 0);
}
