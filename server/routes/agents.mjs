// An agent made by talking (docs/standards/alta-agent-draft-0.1.md §5; server/agents/drafts.mjs). Behind the server's
// token and exact Host and Origin checks like every route.
//
//   GET  /api/agents/drafts?space=<id>      { drafts }: those of the space not finished, the last first
//   POST /api/agents/drafts { space }       cap ask       201 the draft, its conversation opened with the main agent
//                                                         (409 NoSessions: the runtime holds none)
//   GET  /api/agents/drafts/<id>            the draft as the page shows it (404 NoDraft)
//   POST /api/agents/drafts/<id>/create     cap install   202 the owner agrees to the agent as shown: its chart is made and installed
//   POST /api/agents/drafts/<id>/sources { copies?, folder?, books? }     where the books of a skill to make are
//   POST /api/agents/folder {}              { path } a folder the owner picked in the Mac app's own window, or null
//                                           (409 NoWindow: this server is not the app's)
//   POST /api/agents/drafts/<id>/drop       it goes to the archive
//   POST /api/agents/drafts/<id>/tool { do, words?, text? }     what the program `alta-agent` asks, for the agent that holds the
//                                           conversation: { ok, text }. do: show, agents, skills, look, save

import { readBody, send } from "../http.mjs";
import { DEMO } from "../lib/args.mjs";
import { CAPS, turnedOff } from "../lib/caps.mjs";
import { core } from "../lib/core.mjs";
import { describeHost } from "../lib/mode.mjs";

const { isSpaceId } = await core("spaces/space-id.ts");
const ONE = /^\/api\/agents\/drafts\/([a-z0-9]{8})(?:\/(create|sources|drop|tool))?$/;
const drafts = () => import("../agents/drafts.mjs");
const reply = async (res, code, fn) => {
  try { return send(res, code, await fn()); }
  catch (e) { return send(res, e.status ?? 500, e.body ?? { error: e.status ? e.message : "server error" }); }
};
const missing = res => send(res, 404, { error: "no such draft", reason: "NoDraft" });

/** One call of `alta-agent`. A refusal is words for the agent, never an error of the server. */
async function tool(id, b) {
  const D = await drafts(), words = typeof b.words === "string" ? b.words.trim() : "";
  try {
    if (b.do === "show") return { ok: true, ...D.show(id) };
    if (b.do === "agents") return { ok: true, ...D.agents(id) };
    if (b.do === "skills") return { ok: true, ...await D.skills(id, words) };
    if (b.do === "look") return { ok: true, ...await D.lookAt(id, words) };
    if (b.do === "save") return await D.save(id, typeof b.text === "string" ? b.text : undefined);
  } catch (e) { if (e.status) return { ok: false, text: e.message }; throw e; }
  return { ok: false, text: "do: show, agents, skills, look or save" };
}

export default [
  { method: "GET", path: "/api/agents/drafts", handler: (req, res, url) => reply(res, 200, async () => {
    const space = url.searchParams.get("space") ?? "default";
    if (!isSpaceId(space)) throw Object.assign(new Error("space: a space's id"), { status: 400 });
    return { drafts: DEMO ? [] : (await drafts()).waiting(space) };
  }) },
  { method: "POST", path: "/api/agents/drafts", cap: "ask", handler: (req, res) => reply(res, 201, async () => {
    const { space = "default" } = await readBody(req);
    if (DEMO) throw Object.assign(new Error("turned off"), { status: 403, body: { error: "turned off", demo: true } });
    if (!isSpaceId(space)) throw Object.assign(new Error("space: a space's id"), { status: 400 });
    return (await drafts()).start({ space });
  }) },
  { method: "POST", path: "/api/agents/folder", handler: (req, res) => reply(res, 200, async () => { await readBody(req); return { path: await (await import("../lib/pick-folder.mjs")).pickFolder() }; }) },
  { method: "GET", path: "/api/agents/drafts/", prefix: true, handler: (req, res, url) => {
    const m = ONE.exec(url.pathname);
    return !m || m[2] || DEMO ? missing(res) : reply(res, 200, async () => (await drafts()).view(m[1]));
  } },
  { method: "POST", path: "/api/agents/drafts/", prefix: true, handler: async (req, res, url) => {
    const [, id, act] = ONE.exec(url.pathname) ?? [];
    if (!id || !act || DEMO) return missing(res);
    if (act === "create" && !CAPS.install) return send(res, 403, turnedOff("install"));
    if (act === "tool") return reply(res, 200, async () => tool(id, await readBody(req, 256 * 1024)));
    return reply(res, act === "create" ? 202 : 200, async () => {
      const D = await drafts(), b = await readBody(req);
      if (act === "create") return D.create(id, { host: describeHost() });
      if (act === "sources") return D.setSources(id, b);
      return D.drop(id);
    });
  } },
];
