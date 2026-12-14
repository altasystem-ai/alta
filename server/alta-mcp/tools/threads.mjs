// The Alta tools `thread.open` and `thread.read` (RFC 0023 §4, alta-thread-0.1 §2), served by the instance's own Alta
// MCP server. The caller's space, chart and instance come from its token (ctx), never from an argument; `as` is
// checked by the server and given as ctx.agent. A refusal is thrown as { code, message }. No turn's words are logged.

import { threadsFor } from "../../threads/index.mjs";

const AS = { type: "string", pattern: "^[a-z][a-z0-9-]{0,31}$", description: "The agent of this instance that calls, when several allow the tool." };

/** The two tools over a relay (`relayOf(ctx)`: the relay of the caller's home). */
export function threadTools(relayOf = ctx => threadsFor(ctx.home)) {
  const plain = e => { throw { code: e?.code ?? "ThreadError", message: String(e?.message ?? e) }; };
  return [
    {
      tool: "thread.open",
      name: "thread_open",
      description: "Open a thread with another agent of this space: a question, or a task it takes; its answer comes back as the next message.",
      inputSchema: {
        type: "object",
        properties: {
          to: { type: "string", description: "role:<role>, <chart> or <chart>/<agent>, in this space." },
          subject: { type: "string", minLength: 1, maxLength: 120 },
          text: { type: "string", minLength: 1, maxLength: 8000 },
          task: { type: "string", pattern: "^[a-z][a-z0-9-]{0,31}(\\.[a-z][a-z0-9-]{0,31})?$", description: "A task the receiver takes (thread_read lists them)." },
          files: { type: "array", maxItems: 10, items: { type: "string" }, description: "Paths of files in this agent's own folders." },
          as: AS,
        },
        required: ["to", "subject", "text"],
        additionalProperties: false,
      },
      async handler(ctx, args = {}) {
        try { return relayOf(ctx).open(ctx, args); } catch (e) { return plain(e); }
      },
    },
    {
      tool: "thread.read",
      name: "thread_read",
      description: "List the agents of this space this agent may open a thread with and its threads, or read one of its threads.",
      inputSchema: {
        type: "object",
        properties: { thread: { type: "string", pattern: "^th-[a-z0-9]{12}$" }, as: AS },
        additionalProperties: false,
      },
      async handler(ctx, args = {}) {
        try { return relayOf(ctx).read(ctx, args); } catch (e) { return plain(e); }
      },
    },
  ];
}

export default threadTools();
