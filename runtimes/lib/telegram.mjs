// Telegram's Bot API, for every adapter that speaks to it (core.telegram.org/bots/api): the shape of a bot's token, and
// one call. The token is only in the request's URL path (the API's only place for it), over HTTPS, and never in a log, a
// result or an error: every error is scrubbed of it. ALTA_TELEGRAM_API (a fake Bot API) is read only under ALTA_SANDBOX=1.

const API = "https://api.telegram.org";
const base = () => (process.env.ALTA_SANDBOX === "1" && process.env.ALTA_TELEGRAM_API ? process.env.ALTA_TELEGRAM_API : API).replace(/\/+$/, "");

const isSpace = b => b === 0x20 || b === 0x09 || b === 0x0a || b === 0x0d;
const isDigit = b => b >= 0x30 && b <= 0x39;
const isTail = b => isDigit(b) || (b >= 0x41 && b <= 0x5a) || (b >= 0x61 && b <= 0x7a) || b === 0x5f || b === 0x2d;
/**
 * The token without surrounding spaces, as a view of the same Buffer (no copy, no string), or null when it is not
 * the shape of a Telegram bot token (digits, ":", 30 to 64 of A-Z a-z 0-9 _ -). The value is never put in a message.
 */
export function botToken(buf) {
  let s = 0, e = buf.length;
  while (s < e && isSpace(buf[s])) s++;
  while (e > s && isSpace(buf[e - 1])) e--;
  const t = buf.subarray(s, e);
  const colon = t.indexOf(0x3a);
  if (colon < 5 || colon > 12) return null;
  for (let i = 0; i < colon; i++) if (!isDigit(t[i])) return null;
  const tail = t.length - colon - 1;
  if (tail < 30 || tail > 64) return null;
  for (let i = colon + 1; i < t.length; i++) if (!isTail(t[i])) return null;
  return t;
}

/**
 * One Bot API call: { ok: true, result } or { ok: false, error, code }. The token never appears in what comes back.
 * @param {Buffer} token
 * @param {string} method
 * @param {Record<string, any>} [params]
 * @param {{ signal?: AbortSignal, timeout?: number }} [opts]
 * @returns {Promise<{ ok: boolean, result?: any, code?: number, error?: string, migrate?: any, wait?: number }>}
 */
export async function tg(token, method, params = {}, { signal, timeout = 20000 } = {}) {
  const t = token.toString("utf8");
  const scrub = s => String(s ?? "").split(t).join("<token>").slice(0, 200);
  const ctl = new AbortController();
  const stop = () => ctl.abort();
  const timer = setTimeout(stop, timeout);
  signal?.addEventListener("abort", stop, { once: true });
  try {
    const body = new URLSearchParams(Object.entries(params).map(([k, v]) => /** @type {[string, string]} */ ([k, typeof v === "string" ? v : JSON.stringify(v)])));
    const r = await fetch(`${base()}/bot${t}/${method}`, { method: "POST", body, signal: ctl.signal });
    const j = /** @type {any} */ (await r.json().catch(() => ({})));
    if (j?.ok) return { ok: true, result: j.result };
    return { ok: false, code: j?.error_code ?? r.status, error: scrub(j?.description ?? `HTTP ${r.status}`), migrate: j?.parameters?.migrate_to_chat_id, wait: Number(j?.parameters?.retry_after) || 1 };
  } catch (e) {
    return { ok: false, code: 0, error: signal?.aborted ? "cancelled" : scrub(`${e?.name ?? "Error"}: ${e?.cause?.code ?? e?.message ?? e}`) };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", stop);
  }
}
