// /api/host (hosted worlds, alta.control/0.1): what the page may know of its VM's lease, and the game's funnel events.
//   GET  /api/host          { mode, tier?, endsAt?, energy? }: the end of a free world and the LLM energy (0..1),
//                           read from the host's world agent on 127.0.0.1; never a key or a secret
//   POST /api/host/events   { type: quest | first-reply | heard | paywall, value?, detail? }: relayed to the agent,
//                           which adds the VM's secret; closed list, no content. In local mode: accepted, nothing sent.
//   GET  /api/host/plans    the paid plans a free world can become (sizes, prices, what each runs), from the control plane
//   POST /api/host/checkout { plan }: the payment page's address (the provider's page; the card never reaches the
//                           game). The page goes there, and comes back to the world once paid.
import { readBody, send } from "../http.mjs";
import { HOSTED } from "../lib/mode.mjs";

const TYPES = new Set(["quest", "first-reply", "heard", "paywall"]);
const DETAIL = /^[a-z0-9][a-z0-9._:-]{0,63}$/;
const local = url => /^http:\/\/127\.0\.0\.1:\d{2,5}\/[a-z]+$/.test(url ?? "");
const agent = path => { const u = process.env.ALTA_EVENTS_URL; return HOSTED && local(u) ? u.replace(/\/[a-z]+$/, path) : null; };
const PLAN = /^[a-z0-9][a-z0-9-]{0,31}$/;

/** Sends an event to the world agent; never throws, never in local mode. Also used by the server itself (ask). */
export async function hostEvent(type, value, detail) {
  const url = process.env.ALTA_EVENTS_URL;
  if (!HOSTED || !local(url) || !TYPES.has(type)) return false;
  try {
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ type, ...(Number.isInteger(value) && value >= 0 ? { value } : {}), ...(DETAIL.test(detail ?? "") ? { detail } : {}) }) });
    return r.ok;
  } catch { return false; }
}

export default [
  {
    method: "GET", path: "/api/host", handler: async (req, res) => {
      if (!HOSTED || !local(process.env.ALTA_LEASE_URL)) return send(res, 200, { mode: "local" });
      try {
        const l = await (await fetch(process.env.ALTA_LEASE_URL)).json();
        const left = typeof l.energy?.left === "number" ? l.energy.left : null;
        return send(res, 200, { mode: "hosted", tier: l.tier === "paid" ? "paid" : "free", endsAt: typeof l.expiresAt === "string" ? l.expiresAt : null, energy: left === null ? null : { left } });
      } catch { return send(res, 200, { mode: "hosted" }); }
    },
  },
  {
    method: "POST", path: "/api/host/events", handler: async (req, res) => {
      const b = await readBody(req, 2048);
      if (!TYPES.has(b?.type)) return send(res, 400, { error: "unknown event" });
      const sent = await hostEvent(b.type, b.value, b.detail);
      return send(res, 200, { ok: true, sent });
    },
  },
  {
    method: "GET", path: "/api/host/plans", handler: async (req, res) => {
      const url = agent("/plans");
      if (!url) return send(res, 200, { plans: [] });
      try {
        const r = await fetch(url);
        const j = await r.json();
        const plans = (Array.isArray(j.plans) ? j.plans : []).filter(p => p && PLAN.test(p.id ?? "") && p.priceMonthly > 0)
          .map(p => ({ id: p.id, label: p.label, explains: p.explains, cpu: p.cpu, memMb: p.memMb, diskGb: p.diskGb, priceMonthly: p.priceMonthly, currency: p.currency }));
        return send(res, 200, { plans });
      } catch { return send(res, 200, { plans: [] }); }
    },
  },
  {
    method: "POST", path: "/api/host/checkout", handler: async (req, res) => {
      const url = agent("/checkout");
      if (!url) return send(res, 409, { error: "payments are for hosted worlds" });
      const b = await readBody(req, 512);
      if (!PLAN.test(b?.plan ?? "")) return send(res, 400, { error: "choose a plan" });
      try {
        const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ plan: b.plan }) });
        const j = await r.json();
        if (!r.ok || typeof j.url !== "string" || !/^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1):\d+\/)/.test(j.url)) return send(res, r.ok ? 502 : r.status, { error: j.error ?? "payments are not open yet" });
        return send(res, 200, { url: j.url });
      } catch { return send(res, 502, { error: "payments are not reachable" }); }
    },
  },
];
