// What the catalogue keeps between two renders, and its calls to the player's own server. Read only, except "Install",
// which asks for the install quest (POST /api/charts/install, capability install): the quest then runs each change on
// the machine behind its own plan card and the player's yes.

import type { App } from "../../app/registry";
import { NO_FILTERS, queryOf, type Filters, type MarketChart, type MarketDetail, type MarketRepo } from "./model";
import { planUid } from "../../../core/charts/plan-uid";

export interface Template { chart: any; installable: { ok: true } | { ok: false; reason: string; detail?: string } }

export const M = {
  filters: { ...NO_FILTERS } as Filters,
  loaded: false,
  loading: false,
  error: "",
  repos: [] as MarketRepo[],
  charts: [] as MarketChart[],
  /** The chart page shown, if any: its key `<repo>/<id>`, its detail, and what the server says of the pulled chart. */
  shown: null as null | { key: string; detail?: MarketDetail; template?: Template; templateError?: { status: number; message: string; reason?: string }; error?: string },
  busy: false,
  /** The control that had the focus (search, a filter), given back after a redraw. */
  focusKey: "",
  /** The last request: an answer that comes back after a newer request is dropped. */
  seq: 0,
};

export const keyOf = (c: { repo: string | { name: string }; id: string }) => `${typeof c.repo === "string" ? c.repo : c.repo.name}/${c.id}`;

/** Reads the list for the current filters. */
export async function loadList(app: App) {
  const n = ++M.seq;
  M.loading = true; M.error = "";
  try {
    const r = await app.api.call(`/api/market${queryOf(M.filters)}`);
    if (n !== M.seq) return false;
    M.repos = r.repos ?? []; M.charts = r.charts ?? [];
  } catch (e: any) {
    if (n !== M.seq) return false;
    M.error = String(e?.message ?? e);
  } finally { if (n === M.seq) { M.loading = false; M.loaded = true; } }
  return true;
}

/** Reads one chart (every version, the report link) and, when it is on this machine, the chart itself. */
export async function loadDetail(app: App, repo: string, id: string) {
  const key = `${repo}/${id}`;
  M.shown = { key };
  try {
    const d = await app.api.call(`/api/market/chart?id=${encodeURIComponent(id)}&repo=${encodeURIComponent(repo)}`) as MarketDetail;
    if (M.shown?.key !== key) return;
    M.shown.detail = d;
    if (d.versions.some(v => v.pulled || v.installed)) {
      try {
        const t = await app.api.call("/api/charts/template", { method: "POST", body: JSON.stringify({ id }) });
        if (M.shown?.key === key) M.shown.template = { chart: t.chart, installable: t.installable };
      } catch (e: any) { if (M.shown?.key === key) M.shown.templateError = { status: Number(e?.status ?? 0), message: String(e?.message ?? e), ...(e?.body?.reason ? { reason: String(e.body.reason) } : {}) }; }
    }
  } catch (e: any) { if (M.shown?.key === key) M.shown.error = String(e?.message ?? e); }
}

/** Asks for the install quest of a pulled chart; returns its quest uid. */
export async function install(app: App, id: string): Promise<string> {
  const r = await app.api.call("/api/charts/install", { method: "POST", body: JSON.stringify({ id }) });
  return String(r.quest ?? planUid(id, r.space));
}
