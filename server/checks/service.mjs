// service: a local service runs.
//   { url }  it answers on 127.0.0.1 only (an HTTP status under 500);
//   { id }   it is in the services registry (~/.local/state/alta/services/<id>.json, docs/standards/alta-chart-extensions-0.2.md
//            §9), and answers on its port when the registry names one: by its protocol, `http` (default) an HTTP
//            request, `tcp` a plain connection that sends nothing (a queue or a database that does not speak HTTP).
// Read only; the result never carries what the service answered.

import { readFileSync } from "node:fs";
import { connect } from "node:net";
import { join } from "node:path";
import { HOME } from "../lib/paths.mjs";

const ID = /^[a-z][a-z0-9-]{1,31}$/;

async function answers(url) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(3000), redirect: "manual" });
    return r.status < 500 ? { status: "pass", detail: `${url} answers` } : { status: "fail", detail: `${url} answers ${r.status}` };
  } catch { return { status: "fail", detail: `${url} does not answer` }; }
}

function accepts(port) {
  const at = `127.0.0.1:${port}`;
  return new Promise(done => {
    const sock = connect({ host: "127.0.0.1", port });
    const end = r => { sock.destroy(); done(r); };
    sock.setTimeout(3000, () => end({ status: "fail", detail: `${at} does not answer` }));
    sock.once("connect", () => end({ status: "pass", detail: `${at} accepts a connection` }));
    sock.once("error", () => end({ status: "fail", detail: `${at} does not answer` }));
  });
}

export default async function service(k, env, via = "") {
  if (k.id !== undefined) {
    const id = String(k.id);
    if (!ID.test(id)) return { status: "unverifiable", detail: "service: not a service id" };
    let s = null;
    try { s = JSON.parse(readFileSync(join(env?.home ?? HOME, ".local", "state", "alta", "services", `${id}.json`), "utf8")); } catch { /* no state of the service yet */ }
    if (!s || s.id !== id) return { status: "fail", detail: `the service ${id} is not registered${via}` };
    if (Number.isInteger(s.port) && s.port > 0 && s.port < 65536) return s.protocol === "tcp" ? accepts(s.port) : answers(`http://127.0.0.1:${s.port}/`);
    return { status: "pass", detail: `the service ${id} is registered${via}` };
  }
  const url = String(k.url ?? "");
  if (!/^http:\/\/127\.0\.0\.1:\d{2,5}(\/|$)/.test(url)) return { status: "unverifiable", detail: "only 127.0.0.1 services are checked" };
  return answers(url);
}
