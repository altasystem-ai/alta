// Executor browser.signin { site, space? } (RFC 0038 §2): the owner signs in to a site in the agent's own browser.
// The card, the argv and the wait are the bound runtime's (its verb `bind { kind: "browser", provider: "agent-chrome",
// args: { site } }`). Once the run proves a session kept, the server records the site in its space (the spaces file's
// `sites`: when, and until when the browser keeps it), never the session itself.

import { routed } from "../runtimes/route.mjs";
import { DEFAULT_SPACE } from "../spaces/paths.mjs";
import { setSite } from "../spaces/store.mjs";

const r = routed("browser.signin", "bind", a => ({ kind: "browser", provider: "agent-chrome", args: { site: a.site } }));
export default {
  ...r,
  async run(a, ctx = {}) {
    const res = await r.run(a, ctx);
    if (res?.ok) {
      try { setSite(a.space ?? DEFAULT_SPACE, a.site, { at: new Date().toISOString(), ...(typeof res.expires === "string" ? { expires: res.expires } : {}) }); }
      catch (e) { ctx.log?.("the site was signed in, but its record was not written", { error: String(e?.message ?? e).slice(0, 120) }); }
    }
    return res;
  },
};
