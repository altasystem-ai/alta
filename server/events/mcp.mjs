#!/usr/bin/env node
// The events tools for agents, over MCP (docs/standards/alta-event-0.1.md §7): what an agent of a chart calls to say
// that something happened, without a shell. A stdio server on the shared MCP core (server/lib/mcp.mjs), started by
// the runtime the agent runs on; registered there under the name `alta`, its tools are the Alta tools
// `mcp.alta.event_emit` and `mcp.alta.event_names` that a chart allows its agent.
//
//   node server/events/mcp.mjs [--source <name>]      (the module flows-inngest: `flows-inngest event mcp`)
//
//   event_emit { name, data?, id? }   says an event a chart installed here declares (`chart.<chart id>.<name>`) or a
//                                     `custom.<name>` one. Never an event of the engine's catalog: an agent cannot
//                                     say that a run ended or that a recording came in. Same emitter as the command
//                                     and the route: checked, kept in the journal, given to the flows engine.
//   event_names {}                    the events that can be said here, each with its facts
//
// Nothing is run, no file is read but the installed charts' own declarations, and the facts are short values: the
// tool's own words tell the agent never to give the words of a message, the content of a file or a secret.

import { fileURLToPath } from "node:url";
import { createServer, serveStdio, ToolError } from "../lib/mcp.mjs";
import { declaredEvents, E, emit, flush, toInngest } from "./emit.mjs";

export const SERVER_NAME = "alta";

/** The profile of the server. `source`: who the events are said by (`agent` by default). */
export function eventsProfile({ source = "agent" } = {}) {
  return {
    name: "alta-events", version: "0.1.0", title: "Alta events",
    instructions: "Say that something happened on this machine as an event: a name the chart declares and a few facts (an id, a count, a path). Never the words of a message, the content of a file, or a secret. Call event_names to see what can be said.",
    tools: [
      {
        name: "event_emit", title: "Say an event",
        description: "Says that something happened: an event a chart installed on this machine declares (chart.<chart id>.<name>) or a custom.<name> one, with its facts. A fact is a short text (500 characters at most), a number, or true or false: an id, a count, a path. Never give the words of a message, the content of a file, or a secret. `id` makes the same fact said twice count once.",
        inputSchema: {
          type: "object", additionalProperties: false, required: ["name"],
          properties: { name: { type: "string", maxLength: 120 }, data: { type: "object" }, id: { type: "string", maxLength: 160 } },
        },
        handler: async a => {
          if (!E.isSayable(a.name)) throw new ToolError(`${a.name}: an agent says an event a chart declares (chart.<chart id>.<name>) or custom.<name>; the others are said by the engine`);
          const r = emit(a.name, a.data ?? {}, { source, ...(a.id !== undefined ? { id: a.id } : {}) });
          if (!r.ok) throw new ToolError("not an event", { problems: r.problems });
          let sent = null;
          if (toInngest()) { try { sent = (await flush()).left === 0; } catch { sent = false; } }
          return { structured: { id: r.event.id, name: r.event.name, at: r.event.at, sent }, text: `said ${r.event.name} (${r.event.id})` };
        },
      },
      {
        name: "event_names", title: "The events that can be said here",
        description: "Lists the events the charts installed on this machine declare, each with the facts it carries (needs: always; may: sometimes). A custom.<name> event takes any short facts.",
        inputSchema: { type: "object", additionalProperties: false, properties: {} },
        handler: async () => {
          const events = Object.entries(declaredEvents()).map(([name, k]) => ({ name, title: k.title?.en ?? name, needs: k.needs, may: k.may }));
          return { structured: { events, custom: "custom.<one to three words>: any short facts" }, text: events.length ? events.map(e => `${e.name}: ${[...e.needs, ...e.may.map(f => `${f}?`)].join(", ")}`).join("\n") : "no chart installed here declares an event; custom.<name> can be said" };
        },
      },
    ],
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const i = process.argv.indexOf("--source");
  const source = i > 0 ? process.argv[i + 1] : process.env.ALTA_EVENT_SOURCE;
  await serveStdio(createServer(eventsProfile(source && E.EVENT_SOURCE.test(source) ? { source } : {})));
}
