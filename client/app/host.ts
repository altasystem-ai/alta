// The host the client shows (ONBOARDING-V2 §4.6). The server says where it runs (/api/game.host); on the demo state
// only (or without a server), `?host=local|hosted|hosted-paid` replaces it by a reference host, `?axis=<id>` sets the
// marketing axis and `?machine=memory:8Gi,disk:5Gi,cpu:2,gpu:0` what the machine measures, so the demo and the tests can
// play every mode and machine. On a real world all are ignored. This only changes what is shown: the capabilities and
// the authentication stay the server's.

import { refHost, REF_HOSTS, type Host } from "../../core/platform/platform";
import { parseBytes, parseCpu, type Measured } from "../../core/platform/resources";

const AXIS = /^[a-z][a-z0-9-]{0,31}$/;

/** `memory:8Gi,disk:5Gi,cpu:2,gpu:0` → the measures it names (malformed parts are left out); null when none. */
export function machineParam(v: string | null): Measured | null {
  if (!v) return null;
  const m: Measured = {};
  for (const [k, x] of v.split(",").map(p => p.split(":") as [string, string | undefined])) {
    if (x === undefined) continue;
    if (k === "cpu") { const n = parseCpu(x); if (n !== null) m.cpu = n; }
    else if (k === "memory" || k === "disk") { const n = x === "0" ? 0 : parseBytes(x); if (n !== null) m[k] = n; }
    else if (k === "gpu" && (x === "0" || x === "1")) m.gpu = x === "1";
  }
  return Object.keys(m).length ? m : null;
}

/** Pure: the host to show, from the query string, whether the world is the demo state, and the server's host. */
export function shownHost(search: string, demo: boolean, server: Host | undefined): Host | undefined {
  if (!demo) return server;
  const q = new URLSearchParams(search);
  const ref = refHost(q.get("host"));
  let h: Host | undefined = ref ? { ...ref, has: [...ref.has] } : server;
  const axis = q.get("axis");
  if (axis && AXIS.test(axis)) h = { ...(h ?? REF_HOSTS.local), axis };
  const machine = machineParam(q.get("machine"));
  if (machine) h = { ...(h ?? REF_HOSTS.local), machine };
  return h;
}
