// browser { site } (RFC 0038 §2): the agent's own browser (OpenClaw's managed profile) keeps a session for the site.
// Read only (lib/browser.mjs sessionOf): the count and the latest expiry of the site's persistent cookies, never a
// cookie's value; for a site it knows (Facebook, Instagram…), only the cookie set once signed in. Passes when one is kept; `expires` says until when. It cannot prove that the site still
// accepts the session: the words say "kept until", never "valid until".

import { sessionOf, SITE } from "../lib/browser.mjs";

export default async function browser(k, env = {}, via = "") {
  if (typeof k.site !== "string" || !SITE.test(k.site)) return { status: "unverifiable", detail: `browser: a site is one host name${via}` };
  const s = await sessionOf(k.site, { ...(env.home ? { home: env.home } : {}) });
  if (!s) return { status: "unverifiable", detail: `the agent's browser could not be read${via}` };
  if (!s.kept) return { status: "fail", detail: `the agent's browser keeps no session for ${k.site}${via}` };
  return { status: "pass", detail: `the agent's browser keeps a session for ${k.site}${s.expires ? ` until ${s.expires.slice(0, 10)}` : ""}${via}`, ...(s.expires ? { expires: s.expires } : {}) };
}
