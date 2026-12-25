// The WhatsApp of the live test: what stands in for WhatsApp's servers and for the phones, inside a real OpenClaw
// Gateway (scripts/ci/live-whatsapp.mjs). It replaces one function, baileys' `makeWASocket`, in the throwaway copy of
// OpenClaw's WhatsApp plugin; everything above it is the real plugin and the real Gateway: the QR login, the saved
// session, who may write, the pairing codes, the agent's turn, the reply.
//
// It is driven by files in $ALTA_LIVE_WA_DIR:
//   scan            written by the test: the phone scans the QR code shown
//   in-<n>.json     written by the test: a message that arrives, { from, text, group?, fromMe?, lid? } (numbers, no "+")
//   history.json    written by the test: the recent past, given once, { people: [{ number, name }], messages: [{ with, text, ago, fromMe? }] }
//   sent.jsonl      written here: every message OpenClaw sends to WhatsApp, { to, text }
//   seen.jsonl      written here: every message given to OpenClaw, { n }
//   groups.json     written here: the groups the number is in, by address; the test deletes one by taking it off
import { EventEmitter } from "node:events";
import { appendFileSync, existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const DIR = process.env.ALTA_LIVE_WA_DIR;
const ME = process.env.ALTA_LIVE_WA_ME;
const QR_MS = Number(process.env.ALTA_LIVE_WA_QR_MS) || 20000;
const jid = n => `${n}@s.whatsapp.net`;
/** The owner's number as WhatsApp hides it (a LID): a chat with oneself can come under it. */
const LID = "99900011122233";
let ids = 0;
/** The groups of the owner's number: groups.json, the family one first. */
const FAMILY = { "120363000000000103@g.us": { subject: "Family" } };
const groups = () => { try { return JSON.parse(readFileSync(join(DIR, "groups.json"), "utf8")); } catch { return FAMILY; } };
const add = g => { const all = groups(), id = `12036${Date.now()}${++ids}@g.us`; writeFileSync(join(DIR, "groups.json"), JSON.stringify({ ...all, [id]: g })); return id; };

export default function makeWASocket(config) {
  const ev = new EventEmitter(), ws = new EventEmitter();
  ev.setMaxListeners(0);
  const { creds } = config.auth;
  let closed = false, qr = 0;
  const timers = [];
  // Defined, never assigned: Object.assign would keep the values of this moment, and OpenClaw waits for `isClosed`.
  Object.defineProperties(ws, { isOpen: { get: () => !closed }, isClosed: { get: () => closed }, isClosing: { value: false }, isConnecting: { value: false }, close: { value: async () => end() } });
  const end = error => {
    if (closed) return;
    closed = true;
    timers.forEach(clearInterval);
    ev.emit("connection.update", { connection: "close", lastDisconnect: { error, date: new Date() } });
    ws.emit("close");
  };
  const every = (ms, fn) => { const t = setInterval(() => { if (!closed) fn(); }, ms); timers.push(t); };
  const send = async (to, content) => {
    const key = { remoteJid: to, fromMe: true, id: `OUT${process.pid}${++ids}` };
    appendFileSync(join(DIR, "sent.jsonl"), `${JSON.stringify({ to, text: content?.text ?? content?.caption ?? null, kind: Object.keys(content ?? {})[0] ?? null })}\n`);
    const message = { key, message: { conversation: content?.text ?? "" }, messageTimestamp: Math.floor(Date.now() / 1000) };
    // As baileys does (emitOwnEvents): what this device sends comes back as an event.
    process.nextTick(() => ev.emit("messages.upsert", { type: "append", messages: [message] }));
    return message;
  };

  if (!creds.me) {
    // Not linked: a QR code, a new one now and then, until the phone scans it. WhatsApp then asks for a restart (515).
    const show = () => ev.emit("connection.update", { qr: `2@alta-live-${++qr}-${"x".repeat(180)},${Buffer.alloc(32, qr).toString("base64")},${Buffer.alloc(32, 2).toString("base64")},${Buffer.alloc(32, 3).toString("base64")}` });
    setTimeout(() => { if (!closed) { ev.emit("connection.update", { connection: "connecting" }); show(); } }, 300);
    every(QR_MS, show);
    every(300, () => {
      if (!existsSync(join(DIR, "scan"))) return;
      rmSync(join(DIR, "scan"));
      Object.assign(creds, { me: { id: `${ME}:7@s.whatsapp.net`, lid: `${LID}:7@lid`, name: "Owner" }, registered: true, account: { details: "" } });
      ev.emit("creds.update", creds);
      ev.emit("connection.update", { isNewLogin: true, qr: undefined });
      setTimeout(() => end(Object.assign(new Error("Stream Errored (restart required)"), { output: { statusCode: 515 } })), 300);
    });
  } else {
    setTimeout(() => { if (!closed) ev.emit("connection.update", { connection: "open" }); }, 300);
    // What the phone sends once, a moment after it is linked: the recent past.
    setTimeout(() => {
      if (closed || !ev.listenerCount("messages.upsert") || !existsSync(join(DIR, "history.json"))) return;
      const past = JSON.parse(readFileSync(join(DIR, "history.json"), "utf8"));
      rmSync(join(DIR, "history.json"));
      ev.emit("messaging-history.set", { syncType: 3, contacts: past.people.map(p => ({ id: jid(p.number), name: p.name })), chats: [],
        messages: past.messages.map((m, i) => ({ key: { remoteJid: jid(m.with), id: `PAST${i}`, fromMe: m.fromMe === true }, message: { conversation: m.text }, messageTimestamp: Math.floor(Date.now() / 1000) - m.ago })) });
    }, 3000);
    every(300, () => {
      // Only the socket that listens for messages takes them (the login's own socket does not).
      if (!ev.listenerCount("messages.upsert")) return;
      for (const f of readdirSync(DIR).filter(x => /^in-\d+\.json$/.test(x)).sort()) {
        const m = JSON.parse(readFileSync(join(DIR, f), "utf8"));
        rmSync(join(DIR, f));
        const remoteJid = m.lid ? `${LID}@lid` : m.group ? `${m.group}@g.us` : jid(m.from);
        ev.emit("messages.upsert", { type: "notify", messages: [{
          key: { remoteJid, id: `IN${Date.now()}${++ids}`, fromMe: m.fromMe === true, ...(m.group ? { participant: jid(m.from) } : {}) },
          message: { conversation: m.text }, messageTimestamp: Math.floor(Date.now() / 1000), pushName: m.fromMe ? "Owner" : "A contact",
        }] });
        appendFileSync(join(DIR, "seen.jsonl"), `${JSON.stringify({ file: f })}\n`);
      }
    });
  }

  const own = {
    ev, ws, authState: { creds, keys: config.auth.keys }, user: creds.me, logger: config.logger, type: "md",
    end, sendMessage: send, logout: async () => end(),
    groupMetadata: async id => { const g = groups()[id]; if (!g) throw Object.assign(new Error("item-not-found"), { output: { statusCode: 404 } }); return { id, participants: [{ id: jid(ME), admin: null }], ...g }; },
    // A community, as WhatsApp makes it: with its announcements and its general group.
    communityFetchAllParticipating: async () => Object.fromEntries(Object.entries(groups()).filter(([, g]) => g.isCommunity)),
    communityCreate: async subject => { const id = add({ subject, isCommunity: true }); add({ subject, linkedParent: id, isCommunityAnnounce: true }); add({ subject: "General", linkedParent: id }); return { id, subject }; },
    communityCreateGroup: async (subject, participants, linkedParent) => { const id = add({ subject, linkedParent, invited: participants }); return { id, subject }; },
    communityFetchLinkedGroups: async id => ({ communityJid: id, isCommunity: true, linkedGroups: Object.entries(groups()).filter(([, g]) => g.linkedParent === id).map(([k, g]) => ({ id: k, subject: g.subject })) }),
    groupFetchAllParticipating: async () => ({ "120363000000000103@g.us": { id: "120363000000000103@g.us", subject: "Family", participants: [{ id: jid(ME), admin: null }] } }),
    signalRepository: { lidMapping: { getPNForLID: async l => (String(l).startsWith(LID) ? `${ME}@s.whatsapp.net` : null), getLIDForPN: async () => null, storeLIDPNMappings: async () => {} } },
  };
  // Anything else the plugin calls (presence, read marks) does nothing, as WhatsApp answers nothing worth reading.
  return new Proxy(own, { get: (t, k) => (k in t || typeof k === "symbol" || k === "then" || k === "messageRetryManager" ? t[k] : async () => undefined) });
}
