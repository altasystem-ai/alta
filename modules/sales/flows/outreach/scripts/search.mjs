// Finds companies in OpenStreetMap's open data (Overpass API): the kinds of the query (OSM tags) in its areas, those
// with a public site only, the sites already found in this space and the ones to avoid left out. One read-only call
// per area; nothing about a person is asked of OpenStreetMap. Writes `companies` (companies.json).
import { join } from "node:path";
import { address, done, fail, fileIn, folder, history, readJson, siteHost, step, writeJson } from "./lib.mjs";

export const MAX_COMPANIES = 15;
const KEY = /^[a-z][a-z_:]{0,31}$/;
const VALUE = /^[A-Za-z0-9_ -]{1,40}$/;
const AREA = /^[\p{L}0-9 '’.-]{2,60}$/u;

const input = step();
const out = folder(input.writes.companies);
const q = readJson(fileIn(input.reads.query, "query.json") ?? fail("query/query.json is missing: the step query writes it.", "query/query.json manque : c'est l'étape query qui l'écrit."));
const tags = (Array.isArray(q.tags) ? q.tags : []).filter(t => Array.isArray(t) && KEY.test(t[0]) && VALUE.test(t[1])).slice(0, 6);
const areas = (Array.isArray(q.areas) ? q.areas : []).map(a => String(a).trim()).filter(a => AREA.test(a)).slice(0, 3);
if (!tags.length) fail("The query names no kind of company (OpenStreetMap tags, such as office=company): complete the block targets.", "La recherche ne nomme aucun type d'entreprise (étiquettes OpenStreetMap, comme office=company) : compléter le bloc targets.");
if (!areas.length) fail("The query names no town or region: complete the block targets.", "La recherche ne nomme ni ville ni région : compléter le bloc targets.");
const max = Math.min(MAX_COMPANIES, Math.max(1, Number(q.max) || 10));
const avoid = new Set((Array.isArray(q.avoid) ? q.avoid : []).map(siteHost).filter(Boolean));

const h = history(input.dir, { space: input.space });
const contacted = new Set(h.sent.map(s => s.domain));
const esc = s => s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
const found = new Map();
const notes = [];
for (const area of areas) {
  const sel = tags.map(([k, v]) => `nwr["${k}"="${esc(v)}"]["website"](area.a);nwr["${k}"="${esc(v)}"]["contact:website"](area.a);`).join("");
  const ql = `[out:json][timeout:60];area["name"="${esc(area)}"]["boundary"="administrative"]->.a;(${sel});out center tags 300;`;
  let res;
  try {
    res = await fetch("https://overpass-api.de/api/interpreter", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" }, body: new URLSearchParams({ data: ql }).toString(), signal: AbortSignal.timeout(90_000) });
  } catch (e) { notes.push(`${area}: no answer from overpass-api.de (${e.name})`); continue; }
  if (!res.ok) { notes.push(`${area}: overpass-api.de answered ${res.status}`); continue; }
  let data;
  try { data = await res.json(); } catch { notes.push(`${area}: an answer that is not JSON`); continue; }
  for (const el of data?.elements ?? []) {
    const t = el?.tags ?? {};
    const website = String(t.website ?? t["contact:website"] ?? "").trim();
    const host = siteHost(website);
    const name = String(t.name ?? "").trim().slice(0, 120);
    if (!host || !name || found.has(host) || h.seen.has(host) || avoid.has(host) || contacted.has(host)) continue;
    const kind = tags.find(([k, v]) => t[k] === v);
    found.set(host, {
      id: `c${found.size + 1}`, name, website: /^https?:\/\//i.test(website) ? website : `https://${website}`, host,
      kind: kind ? `${kind[0]}=${kind[1]}` : undefined, area,
      town: t["addr:city"] ? String(t["addr:city"]).slice(0, 60) : undefined,
      email: address(t.email ?? t["contact:email"]) ?? undefined,
      osm: `${el.type}/${el.id}`,
    });
  }
}
const companies = [...found.values()].slice(0, max);
writeJson(join(out, "companies.json"), { at: new Date().toISOString(), tags: tags.map(t => t.join("=")), areas, companies, notes });
if (!companies.length && notes.length === areas.length) fail(`OpenStreetMap could not be read: ${notes.join("; ")}`, `OpenStreetMap n'a pas pu être lu : ${notes.join("; ")}`);
done(...(companies.length ? [`${companies.length} new compan${companies.length === 1 ? "y" : "ies"} with a site`, `${companies.length} ${companies.length > 1 ? "nouvelles entreprises" : "nouvelle entreprise"} avec un site`] : ["No new company with a site in these areas: widen the block targets", "Aucune nouvelle entreprise avec un site dans ces zones : élargir le bloc targets"]));
