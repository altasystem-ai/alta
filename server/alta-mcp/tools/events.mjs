// The events tools of Alta's own MCP server (alta-event-0.1 §7): what an agent calls to say that something happened,
// without a shell. The Alta tools `mcp.alta.event_emit` and `mcp.alta.event_names` that a chart allows its agent.
//
//   event_emit { name, data?, id? }   says an event a chart installed here declares (`chart.<chart id>.<name>`) or a
//                                     `custom.<name>` one, in the space of the caller's instance (its token, never an
//                                     argument; none for a chart of the machine scope). Never an event of the engine's
//                                     catalog. Same emitter as the command and the route: checked, kept, given to the
//                                     flows engine.
//   event_names {}                    the events that can be said here, each with its facts
//
// The facts are short values: the tool's own words tell the agent never to give the words of a message, the content
// of a file or a secret.

import { declaredEvents, E, emit, flush, toInngest } from "../../events/emit.mjs";

/** The tools, over an emitter (tests give their own). */
export function eventsTools(em = { declaredEvents, E, emit, flush, toInngest }) {
  return [
    {
      tool: "mcp.alta.event_emit",
      name: "event_emit",
      description: "Says that something happened: an event a chart installed on this machine declares (chart.<chart id>.<name>) or a custom.<name> one, with its facts. A fact is a short text (500 characters at most), a number, or true or false: an id, a count, a path. Never give the words of a message, the content of a file, or a secret. `id` makes the same fact said twice count once.",
      inputSchema: {
        type: "object", additionalProperties: false, required: ["name"],
        properties: { name: { type: "string", maxLength: 120 }, data: { type: "object" }, id: { type: "string", maxLength: 160 } },
      },
      async handler(ctx, a) {
        if (!em.E.isSayable(a.name)) throw { code: "NotSayable", message: `${a.name}: an agent says an event a chart declares (chart.<chart id>.<name>) or custom.<name>; the others are said by the engine` };
        const r = em.emit(a.name, a.data ?? {}, { source: "agent", ...(a.id !== undefined ? { id: a.id } : {}), ...(ctx.space ? { space: ctx.space } : {}) });
        if (!r.ok) throw { code: "NotAnEvent", message: `not an event: ${(r.problems ?? []).join("; ")}` };
        let sent = null;
        if (em.toInngest()) { try { sent = (await em.flush()).left === 0; } catch { sent = false; } }
        return { id: r.event.id, name: r.event.name, at: r.event.at, ...(r.event.space ? { space: r.event.space } : {}), sent };
      },
    },
    {
      tool: "mcp.alta.event_names",
      name: "event_names",
      description: "Lists the events the charts installed on this machine declare, each with the facts it carries (needs: always; may: sometimes). A custom.<name> event takes any short facts.",
      inputSchema: { type: "object", additionalProperties: false, properties: {} },
      async handler() {
        const events = Object.entries(em.declaredEvents()).map(([name, k]) => ({ name, title: k.title?.en ?? name, needs: k.needs, may: k.may }));
        return { events, custom: "custom.<one to three words>: any short facts" };
      },
    },
  ];
}

export default eventsTools();
