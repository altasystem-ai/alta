// A small SMTP client for the step send: TLS from the first byte (port 465) or STARTTLS (port 587), AUTH PLAIN, one
// message per call to send(). Only the hosts the flow's service lists; the app password comes from the step's
// environment and is never printed.
import net from "node:net";
import tls from "node:tls";

/** The mail servers the service `mailbox` names, and how each one is reached. */
export const HOSTS = {
  "smtp.gmail.com": 465, "smtp.office365.com": 587, "smtp.mail.me.com": 587, "smtp.fastmail.com": 465,
  "ssl0.ovh.net": 465, "smtp.ionos.fr": 465, "smtp.ionos.com": 465, "smtp.zoho.eu": 465, "smtp.zoho.com": 465,
  "mail.infomaniak.com": 465, "mail.gandi.net": 465,
};

/** A line-reading session over a socket: read() gives the next full reply { code, text }. */
function session(socket) {
  let buf = "", waiting = null, failed = null;
  const replies = [];
  const pump = () => {
    for (;;) {
      const lines = buf.split("\r\n");
      let end = -1;
      for (let i = 0; i < lines.length - 1; i++) if (/^\d{3} /.test(lines[i]) || /^\d{3}$/.test(lines[i])) { end = i; break; }
      if (end < 0) break;
      const block = lines.slice(0, end + 1);
      buf = lines.slice(end + 1).join("\r\n");
      replies.push({ code: Number(block[end].slice(0, 3)), text: block.map(l => l.slice(4)).join(" ").slice(0, 300) });
    }
    if (waiting && replies.length) { const w = waiting; waiting = null; w.ok(replies.shift()); }
  };
  const onData = d => { buf += d.toString("utf8"); pump(); };
  const onError = e => { failed = e; if (waiting) { const w = waiting; waiting = null; w.no(e); } };
  socket.on("data", onData);
  socket.on("error", onError);
  socket.on("close", () => onError(new Error("connection closed")));
  return {
    read: () => new Promise((ok, no) => {
      if (replies.length) return ok(replies.shift());
      if (failed) return no(failed);
      waiting = { ok, no };
    }),
    write: s => socket.write(s),
    detach: () => { socket.off("data", onData); socket.off("error", onError); socket.removeAllListeners("close"); },
  };
}

export class Smtp {
  constructor({ host, user, pass, name = "localhost", timeout = 60_000 }) { Object.assign(this, { host, user, pass, name, timeout }); }

  async #cmd(line, want) {
    if (line !== null) this.s.write(`${line}\r\n`);
    const r = await this.s.read();
    if (!want.includes(r.code)) throw new Error(`${this.host} answered ${r.code}: ${r.text}`);
    return r;
  }

  async open() {
    const fake = process.env.ALTA_SANDBOX === "1" ? process.env.ALTA_SALES_SMTP_FAKE : undefined;
    const port = HOSTS[this.host];
    if (!fake && !port) throw new Error(`${this.host} is not a mail server this flow may use`);
    const connect = () => new Promise((ok, no) => {
      const opts = { host: this.host, port, servername: this.host, timeout: this.timeout };
      const sock = fake ? net.connect({ host: fake.split(":")[0], port: Number(fake.split(":")[1]) })
        : port === 465 ? tls.connect(opts) : net.connect(opts);
      sock.setTimeout(this.timeout, () => sock.destroy(new Error("timeout")));
      sock.once(fake || port !== 465 ? "connect" : "secureConnect", () => ok(sock));
      sock.once("error", no);
    });
    this.sock = await connect();
    this.s = session(this.sock);
    await this.#cmd(null, [220]);
    await this.#cmd(`EHLO ${this.name}`, [250]);
    if (!fake && port === 587) {
      await this.#cmd("STARTTLS", [220]);
      this.s.detach();
      this.sock = await new Promise((ok, no) => { const t = tls.connect({ socket: this.sock, servername: this.host }, () => ok(t)); t.once("error", no); });
      this.s = session(this.sock);
      await this.#cmd(`EHLO ${this.name}`, [250]);
    }
    await this.#cmd(`AUTH PLAIN ${Buffer.from(`\0${this.user}\0${this.pass}`).toString("base64")}`, [235]);
  }

  /**
   * Sends one message (its full text, CRLF lines): the server's queue id or its refusal. When the whole message went and
   * the server never answered, the error says so (`unanswered`): the message may have left.
   */
  async send(from, to, text) {
    await this.#cmd(`MAIL FROM:<${from}>`, [250]);
    await this.#cmd(`RCPT TO:<${to}>`, [250, 251]);
    await this.#cmd("DATA", [354]);
    const body = text.replace(/\r?\n/g, "\r\n").split("\r\n").map(l => (l.startsWith(".") ? `.${l}` : l)).join("\r\n");
    this.s.write(`${body}\r\n.\r\n`);
    const r = await this.s.read().catch(e => { throw Object.assign(e, { unanswered: true }); });
    if (r.code !== 250) throw new Error(`${this.host} answered ${r.code}: ${r.text}`);
    return r.text;
  }

  async close() {
    try { await this.#cmd("QUIT", [221]); } catch {}
    this.sock?.end();
  }
}
