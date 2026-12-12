// The only network code of `alta` (docs/standards/alta-index-0.1.md §8). Two kinds of calls:
//
//   - remote GET for `alta repo update` and `alta pull`: https only (http only for 127.0.0.1 when ALTA_TEST_HTTP=1),
//     no user name or password in an address, no redirect to another host, a size limit, a timeout, ETag; the only
//     identifying header is the user agent `alta-cli/<version>`. Never called by anything else. Telemetry (opt-in, off
//     until answered) is not here: core/telemetry/telemetry.ts.
//   - the machine's own server (install, upgrade, uninstall, repairs, flow): its token from ALTA_TOKEN, never an argument.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { altaHome } from "./repos";
import { SDK_VERSION } from "../../../packages/sdk/src/index";
import { urlProblem, type UrlRules } from "../../../core/charts/index-format";

export const USER_AGENT = `alta-cli/${SDK_VERSION}`;
/** An index is at most 8 MB; a chart archive at most 20 MB (the chart size limit of alta.chart/0.1). */
export const INDEX_LIMIT = 8 * 1024 * 1024;
export const ARCHIVE_LIMIT = 20 * 1024 * 1024;
export const TIMEOUT_MS = 30_000;
const MAX_REDIRECTS = 3;

/** The address rules of this process: http://127.0.0.1 is accepted only in tests (ALTA_TEST_HTTP=1). */
export const remoteRules = (): UrlRules => ({ allowLoopbackHttp: process.env.ALTA_TEST_HTTP === "1" });

export type Got = { status: 200; bytes: Uint8Array; etag?: string } | { status: 304 } | { status: 404 };

/** GET a remote address. Throws an Error whose message is a sentence for the person. */
export async function remoteGet(address: string, o: { limit: number; etag?: string; timeoutMs?: number }): Promise<Got> {
  const rules = remoteRules();
  let url = address;
  for (let hop = 0; ; hop++) {
    const w = urlProblem(url, rules);
    if (w) throw new Error(`${url}: the address ${w}`);
    let r: Response;
    try {
      r = await fetch(url, {
        method: "GET", redirect: "manual", signal: AbortSignal.timeout(o.timeoutMs ?? TIMEOUT_MS),
        headers: { "User-Agent": USER_AGENT, Accept: "application/json, application/octet-stream", ...(o.etag ? { "If-None-Match": o.etag } : {}) },
      });
    } catch (e) {
      throw new Error(`${url}: no answer (${(e as Error)?.name === "TimeoutError" ? "timed out" : "could not connect"})`);
    }
    if (r.status >= 300 && r.status < 400 && r.status !== 304) {
      const to = r.headers.get("location");
      if (!to || hop >= MAX_REDIRECTS) throw new Error(`${url}: too many redirects`);
      const next = new URL(to, url);
      const from = new URL(url);
      if (next.host !== from.host || next.protocol !== from.protocol) throw new Error(`${url}: redirects to another host (${next.host}); refused`);
      url = next.href;
      continue;
    }
    if (r.status === 304) return { status: 304 };
    if (r.status === 404) return { status: 404 };
    if (r.status !== 200) throw new Error(`${url}: answered ${r.status}`);
    const declared = Number(r.headers.get("content-length") ?? "NaN");
    if (Number.isFinite(declared) && declared > o.limit) throw new Error(`${url}: larger than ${o.limit / 1024 / 1024} MB; refused`);
    const chunks: Uint8Array[] = [];
    let size = 0;
    const reader = r.body?.getReader();
    if (reader) for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > o.limit) { await reader.cancel(); throw new Error(`${url}: larger than ${o.limit / 1024 / 1024} MB; refused`); }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let at = 0;
    for (const c of chunks) { bytes.set(c, at); at += c.length; }
    const etag = r.headers.get("etag") ?? undefined;
    return { status: 200, bytes, ...(etag ? { etag } : {}) };
  }
}

// ------------------------------------------------------------------ the machine's own server

type Json = Record<string, any>;
export interface Server {
  base: string; get: (p: string) => Promise<{ status: number; body: Json }>; post: (p: string, b: unknown) => Promise<{ status: number; body: Json }>;
  /** PUT a file as it is (a Blob from fs.openAsBlob: read as it is sent, never whole in memory). */
  put: (p: string, file: Blob) => Promise<{ status: number; body: Json }>;
}

/** A client of the machine's server (install, upgrade, uninstall, repairs, flow), or the sentence that says what is missing. */
export function server(url: string | undefined): Server | string {
  let token = process.env.ALTA_TOKEN;
  // Not told where: the server running on this Mac (the desktop app or play.sh) says so in a file only this user
  // reads (server/lib/handshake.mjs). Its token is used for that server only, never for an address given here.
  if (!token && url === undefined && process.env.ALTA_PORT === undefined) {
    const found = localServer();
    if (found) { token = found.token; url = found.url; }
  }
  if (!token) return "no server of this machine is running: open the app that runs it (or set ALTA_TOKEN to the token of the machine's server, the ?t= of the address it prints when it starts)";
  let base: URL;
  try { base = new URL(url ?? `http://127.0.0.1:${process.env.ALTA_PORT ?? 8790}`); } catch { return `--server: ${url} is not an address`; }
  if (base.protocol !== "http:" && base.protocol !== "https:") return "--server: an http or https address";
  const origin = base.origin;
  const H = { "X-Alta-Token": token, Origin: origin, "Content-Type": "application/json" };
  const call = async (method: string, p: string, b?: unknown) => {
    const r = b instanceof Blob
      ? await fetch(origin + p, { method, headers: { ...H, "Content-Type": "application/octet-stream" }, body: b })
      : await fetch(origin + p, { method, headers: H, ...(b === undefined ? {} : { body: JSON.stringify(b) }) });
    let body: Json = {};
    try { body = await r.json() as Json; } catch { /* no body */ }
    return { status: r.status, body };
  };
  return { base: origin, get: p => call("GET", p), post: (p, b) => call("POST", p, b), put: (p, f) => call("PUT", p, f) };
}

/** The server this Mac runs now, from ~/.local/share/alta/server.json: only a loopback address, only a live process. */
export function localServer(): { url: string; token: string } | undefined {
  try {
    const j = JSON.parse(readFileSync(join(altaHome(), ".local/share/alta/server.json"), "utf8")) as Json;
    if (j.schema !== "alta.server/0.1" || typeof j.token !== "string" || !j.token || typeof j.url !== "string") return undefined;
    if (!/^http:\/\/127\.0\.0\.1:\d{1,5}$/.test(j.url)) return undefined;
    if (Number.isInteger(j.pid)) { try { process.kill(j.pid, 0); } catch (e) { if ((e as { code?: string }).code === "ESRCH") return undefined; } }
    return { url: j.url, token: j.token };
  } catch { return undefined; }
}
