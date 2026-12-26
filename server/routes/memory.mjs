// The memory a chart of a space keeps for its owner (alta-memory-0.1, RFC 0082): read only, no capability, behind the
// server's token and exact Host check like every route.
//
//   GET /api/memory?space=<id>             200 { state, chart?, title?, flows?, offers?, … the index }: every page without its path
//   GET /api/memory/page?space=<id>&id=<>  200 { page }: one page with its path, each moment with its source; 404
//   GET /api/memory/moments?space=<id>&from=<YYYY-MM>&to=<YYYY-MM>   200 { moments }: every moment of those months
//
// With `--demo` it is the example space's (content/demo/memory.demo.json).
import { send } from "../http.mjs";
import { core } from "../lib/core.mjs";
import { memory } from "../memory/index.mjs";

const { isSpaceId } = await core("spaces/space-id.ts");
const over = answer => async (req, res, url) => {
  const space = url.searchParams.get("space") ?? "";
  if (!isSpaceId(space)) return send(res, 400, { error: "space: a space id" });
  try { return answer(await memory(), res, space, url); } catch { return send(res, 500, { error: "server error" }); }
};

export default [
  { method: "GET", path: "/api/memory", handler: over((m, res, space) => send(res, 200, m.index(space))) },
  { method: "GET", path: "/api/memory/page", handler: over((m, res, space, url) => {
    const page = m.page(space, url.searchParams.get("id") ?? "");
    return page ? send(res, 200, { page }) : send(res, 404, { error: "not found" });
  }) },
  { method: "GET", path: "/api/memory/moments", handler: over((m, res, space, url) => {
    const [from, to] = ["from", "to"].map(k => url.searchParams.get(k) ?? "");
    if (![from, to].every(x => /^\d{4}-\d{2}$/.test(x))) return send(res, 400, { error: "from, to: a month, YYYY-MM" });
    return send(res, 200, { moments: m.moments(space, from, to) });
  }) },
];
