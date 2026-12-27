// A need asked by a value of the chart (`needs.<id>.from: "$<value>"`, alta-chart-extensions-0.2 §4a, RFC 0064): the chart asks
// the question in its own words, in its own place, and the owner's answer names the provider. What each provider of the
// answers brings (its sign-ins, its online service, the chart that puts it on the machine) comes from its row of the
// table (needs.ts), each held by that answer (`when`), exactly as a chart could write it by hand. Pure.

import { choiceProvider, NEED_WHY, needKindOf, needService, NO_PROVIDER, type NeedKind, type Provider } from "./needs";

type Obj = Record<string, unknown>;
type T2 = { en: string; fr: string };
const isObj = (x: unknown): x is Obj => !!x && typeof x === "object" && !Array.isArray(x);

/** The kinds a value may ask: those bound to nothing but their provider's own connection (never a mind, a browser or a database). */
export const ASKED_KINDS: readonly NeedKind[] = ["channel", "speech", "transcription", "embeddings"];

/** A need asked by a value: the value, and the provider each of its answers names. */
export interface AskedNeed { id: string; kind: NeedKind; value: string; why: T2; answers: { choice: string; provider: Provider }[] }

/** The needs of a chart a value asks, in their order; one that is not well written is left out (lint reports it). */
export function askedNeeds(c: unknown): AskedNeed[] {
  if (!isObj(c) || !isObj(c.needs) || !isObj(c.values)) return [];
  const values = c.values;
  return Object.entries(c.needs).flatMap(([id, d]): AskedNeed[] => {
    const value = isObj(d) && typeof d.from === "string" ? /^\$([a-z][a-z0-9-]*)$/.exec(d.from)?.[1] : undefined;
    const kind = needKindOf(id, d), v = value === undefined ? undefined : values[value];
    if (!isObj(d) || !value || !kind || !isObj(v) || !Array.isArray(v.choices)) return [];
    const answers = v.choices.filter(isObj).filter(x => x.id !== NO_PROVIDER && !x.soon)
      .flatMap(x => { const p = choiceProvider(kind, x.id); return p ? [{ choice: String(x.id), provider: p }] : []; });
    return [{ id, kind, value, why: (isObj(d.why) ? d.why : NEED_WHY[kind]) as T2, answers }];
  });
}

const done = new WeakMap<object, unknown>();
/**
 * The chart with what its asked needs bring written in it: one sign-in per connection of each provider, one online
 * service, one required chart, each with the answer that asks for it. What the chart writes itself under the same id
 * stays. A chart with no asked need is given back as it is; done twice, it changes nothing.
 */
export function withAsked<C>(c: C): C {
  if (!isObj(c)) return c;
  const known = done.get(c);
  if (known) return known as C;
  const asked = askedNeeds(c);
  if (!asked.length) return c;
  const signins: Obj = { ...(isObj(c.signins) ? c.signins : {}) };
  const services: unknown[] = isObj(c.external) && Array.isArray(c.external.services) ? [...c.external.services] : [];
  const charts: unknown[] = isObj(c.requires) && Array.isArray(c.requires.charts) ? [...c.requires.charts] : [];
  const has = (list: unknown[], id: string) => list.some(x => isObj(x) && x.id === id);
  // Two needs may name one provider, each by its own value: what the first brought holds for its answer only, so the
  // second brings its own copy, under its need's name. What the chart writes itself (no name of a value here) stays alone.
  const by = new Map<string, string | null>([...Object.keys(signins).map(id => `signin/${id}`),
    ...services.filter(isObj).map(x => `service/${String(x.id)}`), ...charts.filter(isObj).map(x => `chart/${String(x.id)}`)].map(at => [at, null]));
  /** Is it already there for this value, the chart's own, or (`false`) for another value only? */
  const covers = (at: string, value: string) => { if (!by.has(at)) by.set(at, value); const v = by.get(at); return v === null || v === value; };
  const idFor = (what: string, id: string, n: AskedNeed) => (covers(`${what}/${id}`, n.value) ? id : `${id}-${n.id}`);
  for (const n of asked) for (const { choice, provider: p } of n.answers) {
    const when = { value: n.value, is: [choice] };
    p.signins.forEach((s, i) => {
      const own = s.why as T2;
      // The first connection says what it is for in the chart's words, after the provider's own.
      const requires = s.requires?.map(x => (p.signins.some(y => y.id === x) ? idFor("signin", x, n) : x));
      signins[idFor("signin", s.id, n)] ??= { use: s.use, args: { ...s.args }, proof: s.proof, why: i ? own : { en: `${own.en} ${n.why.en}`, fr: `${own.fr} ${n.why.fr}` }, ...(requires ? { requires } : {}), when };
    });
    const sv = needService(n.id, p, true);
    if (sv) { const { need: _, ...x } = sv as Obj, id = idFor("service", `need-${p.id}`, n); if (!has(services, id)) services.push({ ...x, id, purpose: n.why, when }); }
    if (p.chart && p.chart !== c.id && (!covers(`chart/${p.chart}`, n.value) || !has(charts, p.chart))) charts.push({ id: p.chart, version: ">=0.0.0", when });
  }
  const out = {
    ...c,
    ...(Object.keys(signins).length ? { signins } : {}),
    ...(services.length ? { external: { ...(isObj(c.external) ? c.external : {}), services } } : {}),
    ...(charts.length ? { requires: { ...(isObj(c.requires) ? c.requires : {}), charts } } : {}),
  };
  done.set(c, out);
  done.set(out, out);
  return out as C;
}
