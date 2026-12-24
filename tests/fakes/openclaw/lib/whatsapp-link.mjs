// Fake `openclaw gateway call alta-link.whatsapp.groups|messages --admin --json --params <json>`: the Gateway methods of
// Alta's own plugin, answered by the plugin's own code (runtimes/openclaw/plugin) on a WhatsApp kept in a file,
// $ALTA_USER_HOME/.fake-whatsapp.json: { groups: { <id>: { subject, linkedParent?, … } } }. A person deletes a group by
// taking it off that file.
//   FAKE_OPENCLAW_WA_GROUPS_MAX=<n>   WhatsApp refuses to make more than n groups (rate-overlimit)
//   FAKE_OPENCLAW_WA_APART=1          the plugin does not see the connection until `gateway restart`
//   FAKE_OPENCLAW_WA_SILENT=1         the connection does not answer
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { community } from "../../../../runtimes/openclaw/plugin/community.mjs";
import { messages } from "../../../../runtimes/openclaw/plugin/messages.mjs";

const refused = message => ({ code: 1, stdout: JSON.stringify({ ok: false, error: { type: "gateway_request_error", code: "UNAVAILABLE", message } }) + "\n" });
export async function linkCall({ argv, env }) {
  const home = env.ALTA_USER_HOME ?? "/nonexistent", state = join(home, ".openclaw"), file = join(home, ".fake-whatsapp.json");
  if (!existsSync(join(state, "extensions", "alta-link", "package.json"))) return refused(`unknown method: ${argv[1]}`);
  // Alta's plugin put in while the Gateway ran: it does not see the connection until a restart.
  const restarted = existsSync(join(home, ".fake-openclaw-restarted"));
  if (env.FAKE_OPENCLAW_WA_APART === "1" && !restarted && argv[1] === "alta-link.whatsapp.groups") return refused("WhatsApp is not connected");
  if (env.FAKE_OPENCLAW_WA_SILENT === "1") return refused("WhatsApp is not connected");
  const p = JSON.parse(argv[argv.indexOf("--params") + 1]);
  if (argv[1] === "alta-link.whatsapp.messages") {
    const store = messages({ state });
    try {
      if (p.op === "status") return { stdout: JSON.stringify({ ...store.status(), connected: env.FAKE_OPENCLAW_WA_APART !== "1" || restarted }) + "\n" };
      if (p.op === "chats") return { stdout: JSON.stringify({ chats: store.chats({ all: true, limit: 500 }).map(({ id, chat, group }) => ({ id, chat, group })), aside: store.aside() }) + "\n" };
      if (p.op === "forget") { store.forget(); return { stdout: JSON.stringify(store.status()) + "\n" }; }
      if (p.op === "erase") return { stdout: JSON.stringify({ erased: store.erase() }) + "\n" };
      return refused("unknown operation");
    } finally { store.close(); }
  }
  const read = () => { try { return JSON.parse(readFileSync(file, "utf8")); } catch { return { groups: {}, made: 0 }; } };
  const add = g => {
    const s = read();
    if (s.made >= Number(env.FAKE_OPENCLAW_WA_GROUPS_MAX ?? Infinity)) throw new Error("rate-overlimit");
    const id = `1203630000001${String(++s.made).padStart(5, "0")}@g.us`;
    s.groups[id] = g;
    writeFileSync(file, JSON.stringify(s));
    return id;
  };
  const all = () => Object.entries(read().groups);
  const sock = {
    groupMetadata: async id => { const g = read().groups[id]; if (!g) throw Object.assign(new Error("item-not-found"), { output: { statusCode: 404 } }); return { id, ...g }; },
    communityFetchAllParticipating: async () => Object.fromEntries(all().filter(([, g]) => g.isCommunity).map(([id, g]) => [id, { id, ...g }])),
    communityCreate: async subject => { const id = add({ subject, isCommunity: true }); add({ subject, linkedParent: id, isCommunityAnnounce: true }); add({ subject: "General", linkedParent: id }); return { id, subject }; },
    communityCreateGroup: async (subject, invited, linkedParent) => ({ id: add({ subject, linkedParent, invited }), subject }),
    communityFetchLinkedGroups: async id => ({ linkedGroups: all().filter(([, g]) => g.linkedParent === id).map(([k, g]) => ({ id: k, subject: g.subject })) }),
  };
  try { return { stdout: JSON.stringify(await community(sock, p)) + "\n" }; } catch (e) { return refused(String(e.message)); }
}
