// The WhatsApp of the live test: what stands in for WhatsApp's servers and for the phones, inside a real OpenClaw
// Gateway (scripts/ci/live-whatsapp.mjs). It replaces one function, baileys' `makeWASocket`, in the throwaway copy of
// OpenClaw's WhatsApp plugin; everything above it is the real plugin and the real Gateway: the QR login, the saved
// session, who may write, the pairing codes, the agent's turn, the reply.
//
// It is driven by files in $ALTA_LIVE_WA_DIR:
//   scan            written by the test: the phone scans the QR code shown
//   in-<n>.json     written by the test: a message that arrives, { from, text, group?, fromMe?, lid? } (numbers, no "+")
//   sent.jsonl      written here: every message OpenClaw sends to WhatsApp, { to, text }
//   seen.jsonl      written here: every message given to OpenClaw, { n }
import { EventEmitter } from "node:events";
import { appendFileSync, existsSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const DIR = process.env.ALTA_LIVE_WA_DIR;
const ME = process.env.ALTA_LIVE_WA_ME;
const QR_MS = Number(process.env.ALTA_LIVE_WA_QR_MS) || 20000;
const jid = n => `${n}@s.whatsapp.net`;
/** The owner's number as WhatsApp hides it (a LID): a chat with oneself can come under it. */
const LID = "99900011122233";
let ids = 0;

export default function makeWASocket(config) {
  const ev = new EventEmitter(), ws = new EventEmitter();
  ev.setMaxListeners(0);
  const { creds } = config.auth;
  let closed = false, qr = 0;
  const timers = [];
  Object.assign(ws, { get isOpen() { return !closed; }, get isClosed() { return closed; }, get isClosing() { return false; }, get isConnecting() { return false; }, close: async () => end() });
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
    groupMetadata: async id => ({ id, subject: "Family", participants: [{ id: jid(ME), admin: null }] }),
    groupFetchAllParticipating: async () => ({ "120363000000000103@g.us": { id: "120363000000000103@g.us", subject: "Family", participants: [{ id: jid(ME), admin: null }] } }),
    signalRepository: { lidMapping: { getPNForLID: async l => (String(l).startsWith(LID) ? `${ME}@s.whatsapp.net` : null), getLIDForPN: async () => null, storeLIDPNMappings: async () => {} } },
  };
  // Anything else the plugin calls (presence, read marks) does nothing, as WhatsApp answers nothing worth reading.
  return new Proxy(own, { get: (t, k) => (k in t || typeof k === "symbol" || k === "then" || k === "messageRetryManager" ? t[k] : async () => undefined) });
}
