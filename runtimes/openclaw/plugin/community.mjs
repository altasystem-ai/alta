// The owner's WhatsApp community, made on the link OpenClaw already holds: WhatsApp takes one connection per linked
// device, so the plugin asks the one the Gateway keeps open, and opens none. Its Gateway method (index.mjs) answers the
// adapter's executor channel.topics, which keeps each address as soon as it is made (exec/whatsapp-groups.mjs).
//
//   community { name, about }   the community, and the general group WhatsApp makes with it: { id, general }
//   group { name, parent }      one group of it: { id }
//   here { ids }                those of these groups the number is still in: { ids }
//
// Every group is made with nobody but the owner. `sock` is baileys' socket (OpenClaw's plugin @openclaw/whatsapp).

const GROUP = /^\d+(-\d+)?@g\.us$/;
const NAME_MAX = 100, MANY = 500;
const named = v => { const s = typeof v === "string" ? v.trim() : ""; if (!s || /[\x00-\x1f\x7f]/.test(s)) throw new Error("a name is missing"); return [...s].slice(0, NAME_MAX).join(""); };
const address = v => { if (!GROUP.test(String(v))) throw new Error("not a group"); return String(v); };
/** WhatsApp says a group is gone, or not this number's any more. */
const gone = e => [401, 403, 404, 406].includes(Number(e?.output?.statusCode ?? e?.data)) || /item-not-found|forbidden|not-authorized/i.test(String(e?.message));

/** The groups of a community that people write in: not the community itself, nor its announcements. */
async function rooms(sock, parent) {
  const { linkedGroups = [] } = (await sock.communityFetchLinkedGroups(parent)) ?? {};
  const out = [];
  for (const g of linkedGroups) {
    if (!GROUP.test(String(g?.id))) continue;
    const m = await sock.groupMetadata(g.id);
    if (!m.isCommunity && !m.isCommunityAnnounce) out.push({ id: g.id, subject: m.subject });
  }
  return out;
}

export async function community(sock, { op, name, about, parent, ids }) {
  if (op === "community") {
    const subject = named(name), all = async () => Object.values((await sock.communityFetchAllParticipating()) ?? {});
    const before = new Set((await all()).map(c => c.id));
    // Made, but not described in the answer: it is the one that was not there before.
    const id = address((await sock.communityCreate(subject, typeof about === "string" ? about.slice(0, 500) : ""))?.id ?? (await all()).find(c => !before.has(c.id) && c.subject === subject)?.id);
    // Never lost for a general group that could not be read: the executor then makes one.
    const general = await rooms(sock, id).then(r => r[0]?.id, () => undefined);
    return { id, ...(general ? { general } : {}) };
  }
  if (op === "group") {
    // Their list alone: asking about each group, for each group made, is what WhatsApp limits.
    const linked = async () => ((await sock.communityFetchLinkedGroups(to))?.linkedGroups ?? []).filter(g => GROUP.test(String(g?.id)));
    const subject = named(name), to = address(parent), before = new Set((await linked()).map(g => g.id));
    return { id: address((await sock.communityCreateGroup(subject, [], to))?.id ?? (await linked()).find(g => !before.has(g.id) && g.subject === subject)?.id) };
  }
  if (op === "here") {
    const left = [];
    if (Array.isArray(ids) && ids.length > MANY) throw new Error(`at most ${MANY} groups at once`);
    // One question for all of them; a group it does not list is asked about by itself, so none is called gone on a doubt.
    const mine = await Promise.resolve(sock.groupFetchAllParticipating?.()).then(all => new Set(Object.keys(all ?? {})), () => new Set());
    for (const id of (Array.isArray(ids) ? ids : []).map(address)) {
      if (mine.has(id)) { left.push(id); continue; }
      try { await sock.groupMetadata(id); left.push(id); } catch (e) { if (!gone(e)) throw e; }
    }
    return { ids: left };
  }
  throw new Error("unknown operation");
}
