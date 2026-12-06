// An automation of the system map exists (and is on or off, when asked; and ran within the last hours, when asked:
// `ranWithinHours`, read from the map's `last_run_at`, docs/standards/alta-chart-0.1.md §12).

export default async function automation(k, env, via) {
  const want = String(k.key ?? "").toLowerCase();
  const hits = (env.map?.automations ?? []).filter(a => a.id === k.key || String(a.name ?? "").toLowerCase().includes(want));
  const good = hits.find(a => k.enabled === undefined || a.enabled === k.enabled);
  if (!good) return { status: "fail", detail: hits.length ? `automation "${hits[0].name}" is off${via}` : `no automation matching "${k.key}"${via}` };
  if (k.ranWithinHours !== undefined) {
    const at = Date.parse(good.last_run_at ?? "");
    if (!Number.isFinite(at)) return { status: "fail", detail: `automation "${good.name}" has not run yet${via}` };
    const hours = (Date.now() - at) / 3600000;
    if (hours > Number(k.ranWithinHours)) return { status: "fail", detail: `automation "${good.name}" last ran ${Math.round(hours)} h ago${via}` };
  }
  return { status: "pass", detail: `automation "${good.name}"${via}` };
}
