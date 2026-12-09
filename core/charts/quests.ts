/**
 * How the game renders a chart. The game is one renderer of a release among others (`alta status`, a dashboard): a
 * chart knows nothing of quests. This file is the only place where chart words become game words (GAME_RENDERING),
 * as a pure function of the chart, the machine and the release; the game plays what it returns like any other
 * alta.quests/0.3 fragment.
 *
 *   <branch>.<chart>.install   consent, charts required first, then the parts in install order, each preceded by the
 *                              need, sign-in and value steps it waits for (RFC 0003 §3), then the ready proofs
 *   <branch>.<chart>.remove    each part's undo in reverse order, when its executor has one
 *   <branch>.<chart>.rollback  after `alta rollback`: the parts and proofs of the revision gone back to
 *
 * The owner's values are given at admission (the install dialog, `alta install --values`, POST /api/charts/install) or
 * by the value steps (`value-<id>`), and kept in the release record; references `"$<id>"` are resolved here into
 * literal arguments, so a plan card always shows what will run. A sign-in's secret or one-time arguments (a token, a pairing code) and the account's address become inputs of its step,
 * never a value. No I/O.
 */

import type { Host } from "../platform/platform";
import { supports } from "../platform/platform";
import { missing as missingResources, type Resources } from "../platform/resources";
import type { Check } from "../steps/checks";
import type { Choice, Input, Step } from "../steps/step";
import type { QuestDef, QuestFragment, QuestFrom } from "../quests/standard";
import { EXECUTORS, paramKind, type ParamSpec } from "../runs/executors";
import { signinTool } from "../runs/signin";
import { type Chart, type ChartPart, partOrder } from "./chart";
import type { Value } from "./values";
import type { ConditionReason } from "./conditions";
import { DATA_WORDS, externalWidenings, LOCALITIES, LOCALITY_WORDS, localityOf, servicesFor, type ExternalService, type Locality } from "./external";
import { canonicalJson } from "./catalog";
import { riskLines, riskOf } from "./risk";
import { repairLines, repairPlan, type RepairPolicy } from "./repairs";
import { bind, bindingLines, bindingWords, checkNeedRefs, needRefOf, needsOf, provider, siteSignins, type Binding, type NeedKind, type Provider, type World } from "./needs";
import { allOf, bindingIds, bindPartId, boundProof, connects, expandChart, MAIN_PART_ID, withBindings, withMainPart } from "./bindings";
import { satisfies } from "./semver";
import { holds, prefilled, refOf, resolveRefs, valueInput, withDefaults, type ValueSources } from "./values";
import { isGeneratedStepId } from "../quests/standard";

/** Chart words → the game's words (what the docs page "How the game renders a chart" lists). */
export const GAME_RENDERING = [
  { chart: "release (install)", game: "quest", how: "<branch>.<chart>.install: the owner's yes (the release is written then), the charts required, then each part preceded by the needs, sign-ins and values it waits for, then the proofs" },
  { chart: "uninstall", game: "quest", how: "<branch>.<chart>.remove: each part's undo, in reverse order" },
  { chart: "rollback", game: "quest", how: "<branch>.<chart>.rollback: the owner's yes, then the parts and proofs of the revision gone back to" },
  { chart: "part", game: "quest step", how: "an action step: its executor's plan card, then the owner's yes" },
  { chart: "sign-in", game: "quest step", how: "an action step that asks the secret or the code at its step, never as a value" },
  { chart: "proof", game: "achievement", how: "a check step that turns green when the proof holds" },
  { chart: "requires", game: "talent tree", how: "a check step per chart required: the tree shows what unlocks what" },
  { chart: "capability", game: "skill", how: "what the chart lets the agents do, shown as a skill once its proofs hold" },
  { chart: "locality, services", game: "a line and a list on the consent step", how: "how much it needs the network, then each online service that applies: why, account or not, what leaves the machine" },
  { chart: "value", game: "quest step", how: "`value-<id>`: a choice (a choice or a yes/no value) or one field (any other kind), kept in the release; filled by `from`, it shows the answer and \"change\"" },
  { chart: "need", game: "a line on the consent step, a choice step, then sign-in steps", how: "the consent step says which provider each need is bound to (\"will think with the Claude subscription · change\"); `need-<id>` lists the providers this machine can carry, answered with no question when the player's own pick, their default or the only candidate fits (\"change\" when there is more than one), asked otherwise; then the provider's sign-ins when it is not connected yet, or one sign-in step per site of a browser; a mind signed in to is then bound into the runtime (\"Connect {runtime} to the Claude subscription\", the runtime named by its manifest title)" },
] as const;

type T2 = { en: string; fr: string };
const t = (en: string, fr: string): T2 => ({ en, fr });

/** What a machine already has: the installed charts and their versions. */
export type Installed = Record<string, string>;

/** Can this chart be installed here, and if not, why (a condition reason and one line). `world`: the player's bindings (a need no provider fits greys it). */
export function installability(c: Chart, host: Host, world?: World): { ok: true } | { ok: false; reason: ConditionReason; detail: string } {
  const s = supports(c.support as never, host);
  if (!s.ok) {
    const reason: ConditionReason = s.reason === "os" ? "OsNotListed" : s.reason === "arch" ? "ArchNotListed" : s.reason === "hosted" ? "HostedNo" : "NeedsMissing";
    return { ok: false, reason, detail: s.detail ?? "not on this machine" };
  }
  const short = missingResources(c.resources as Resources | undefined, host as never);
  if (short.length) return { ok: false, reason: "ResourcesShort", detail: short.map(x => x.key).join(", ") };
  const unmet = Object.values(bind(c, world ?? {}, host)).find(b => b.status === "unmet");
  if (unmet) return { ok: false, reason: "NeedUnmet", detail: (unmet.reason as T2 | undefined)?.en ?? unmet.need };
  return { ok: true };
}

/** The undo of a part as another executor of the closed list, when there is one. */
const INVERSE: Record<string, string> = { "agent.create": "agent.archive", "automation.enable": "automation.disable", "automation.disable": "automation.enable" };

/** A step title for a part, from its own title or from what its executor does. */
export function partTitle(p: ChartPart, args: Record<string, unknown>, undo = false): T2 {
  if (p.title && !undo) return p.title as T2;
  const x = String(args.agent ?? args.key ?? args.id ?? args.model ?? args.ref ?? args.pkg ?? "");
  switch (undo ? INVERSE[p.do] : p.do) {
    case "agent.create": return t(`Create the agent ${x}`, `Créer l'agent ${x}`);
    case "agent.archive": return t(`Put the agent ${x} away`, `Ranger l'agent ${x}`);
    case "automation.enable": return t(`Turn on ${x}`, `Activer ${x}`);
    case "automation.disable": return t(`Turn off ${x}`, `Désactiver ${x}`);
    case "workflow.install": return t(`Install ${x}`, `Installer ${x}`);
    case "skill.install": return t(`Add the skill ${x}`, `Ajouter la compétence ${x}`);
    case "model.pull": return t(`Download the model ${x}`, `Télécharger le modèle ${x}`);
    case "pkg.install": return t(`Install ${x}`, `Installer ${x}`);
    default: return t(`Do: ${p.id}`, `Faire : ${p.id}`);
  }
}

/** A step title for a chart's own sign-in, from what its executor connects; its `why` goes under it. */
const signinToolLabel = (tool: unknown) => signinTool(tool)?.label;
export function signinTitle(use: string, args: Record<string, unknown>, id: string): T2 {
  const name = (x: unknown) => { const w = String(x ?? id); return w === "remarkable" ? "reMarkable" : w === "ipad" ? "iPad" : w.charAt(0).toUpperCase() + w.slice(1); };
  switch (use) {
    case "connector.connect": return t(`Connect the ${name(args.id)} account`, `Brancher le compte ${name(args.id)}`);
    case "tablet.pair": return args.device === "ipad" ? t("Set up the iPad", "Préparer l'iPad") : t(`Pair the ${name(args.device)}`, `Appairer la ${name(args.device)}`);
    case "channel.connect": return t(`Connect ${name(args.channel)}`, `Brancher ${name(args.channel)}`);
    case "channel.pair-approve": return t(`Approve the pairing on ${name(args.channel)}`, `Valider l'appairage sur ${name(args.channel)}`);
    case "signin.cli": {
      // The tool's own words ("reMarkable" for rmapi), the program's name otherwise.
      const label = signinToolLabel(args.tool);
      return args.flow === "page-code" ? t(`Connect ${label?.en ?? name(args.tool)}`, `Brancher ${label?.fr ?? name(args.tool)}`)
        : t(`Sign in to ${label?.en ?? name(args.tool)}`, `Se connecter à ${label?.fr ?? name(args.tool)}`);
    }
    default: return t(`Sign in: ${id}`, `Connexion : ${id}`);
  }
}

/**
 * The needs and values a part waits for (RFC 0003 §3): those its `requires` and its `args` name, and those of what its
 * arguments name: the agent an `agent.create` makes (its model, channel, permissions, and the automations of that
 * agent), the automation an `automation.enable` turns on. In the chart's order of appearance.
 */
export function partRefs(c: Chart, p: ChartPart): { needs: string[]; values: string[] } {
  const needs: string[] = [], values: string[] = [];
  const walk = (x: unknown): void => {
    if (typeof x === "string") {
      const n = needRefOf(x), v = refOf(x);
      if (n !== undefined && !needs.includes(n)) needs.push(n);
      if (v !== undefined && !values.includes(v)) values.push(v);
    } else if (Array.isArray(x)) x.forEach(walk);
    else if (x && typeof x === "object") Object.values(x).forEach(walk);
  };
  walk((p.requires ?? []).filter(r => needRefOf(r) !== undefined));
  walk(p.args ?? {});
  const named = String(p.args?.agent ?? p.args?.key ?? "");
  if (p.do === "agent.create") {
    walk((c.agents ?? []).find(a => a.id === named));
    walk((c.automations ?? []).filter(a => a.agent === named));
  }
  if (p.do === "automation.enable") walk((c.automations ?? []).find(a => a.key === named));
  return { needs, values };
}

/** Inputs a sign-in's step asks at that moment: the executor's secret and one-time arguments the chart cannot write. */
function askedInputs(exId: string, given: Record<string, unknown>): { inputs: Input[]; args: Record<string, unknown> } {
  const spec = EXECUTORS.find(e => e.id === exId)?.args ?? {};
  const inputs: Input[] = [], args: Record<string, unknown> = {};
  for (const [k, s] of Object.entries(spec) as [string, ParamSpec][]) {
    if (given[k] !== undefined) continue;
    if (exId === "signin.cli" && k === "token" && given.flow !== "secret") continue; // only the secret flow takes one
    const kind = paramKind(s);
    const optional = (s as { required?: boolean }).required === false;
    if (kind === "secret") inputs.push({ id: k, kind: "secret", ...(optional ? { required: false } : {}), label: t("Paste it here (sent to this machine only, never kept)", "À coller ici (envoyé à cette machine seulement, jamais gardé)") } as Input);
    else if (optional) continue;
    // The account's address (connector.connect): typed at the sign-in itself, so an account already connected asks
    // nothing. Never a value of the chart.
    else if (kind === "email") inputs.push({ id: k, kind: "email", label: t("The account's address", "L'adresse du compte") } as Input);
    else if (/^(code|token|key|password)$/.test(k)) {
      const o = s as { max?: number; pattern?: string };
      inputs.push({ id: k, kind: "text", ...(o.max ? { max: o.max } : {}), ...(o.pattern ? { pattern: o.pattern } : {}), label: t("The code received", "Le code reçu") } as Input);
    } else continue;
    args[k] = { input: k };
  }
  return { inputs, args };
}

/**
 * What the chart needs of the network, as the consent step says it (and `alta template`): one line for the level, then
 * one row per online service that applies to these values. Empty for a data chart.
 */
export function networkLines(c: Chart, chosen: Record<string, unknown>): { en: string[]; fr: string[] } {
  if (c.kind === "quest-pack" || c.kind === "universe" || c.kind === "cosmetic") return { en: [], fr: [] };
  const declared = LOCALITIES.includes(c.locality as Locality) ? (c.locality as Locality) : undefined;
  // With needs, the level is computed from the providers they are bound to (never more local than declared).
  const computed = Object.keys(needsOf(c)).length ? localityOf(c as never, chosen) : undefined;
  const level = declared && computed ? LOCALITIES[Math.max(LOCALITIES.indexOf(declared), LOCALITIES.indexOf(computed))] : declared ?? computed ?? "undeclared";
  const lw = LOCALITY_WORDS[level] as T2;
  const out = { en: [lw.en], fr: [lw.fr] };
  for (const sv of servicesFor(c, chosen)) {
    const installOnly = Array.isArray(sv.phase) && sv.phase.length === 1 && sv.phase[0] === "install";
    const data = (sv.data ?? []).filter(d => d !== "none" && DATA_WORDS[d]);
    const purpose = (sv.purpose ?? {}) as Partial<T2>;
    const en = [`${sv.name}: ${purpose.en ?? ""}`.trim()], fr = [`${sv.name} : ${purpose.fr ?? ""}`.trim()];
    if (installOnly) { en.push("Only to install."); fr.push("Seulement pour l'installer."); }
    else if (sv.required === false) { en.push("Optional."); fr.push("Facultatif."); }
    if (sv.account === "free" || sv.account === "paid") {
      en.push(sv.account === "paid" ? "A paid account is needed." : "An account is needed.");
      fr.push(sv.account === "paid" ? "Il faut un compte payant." : "Il faut un compte.");
    }
    if (!installOnly && data.length) {
      en.push(`What leaves this machine: ${data.map(d => (DATA_WORDS[d] as T2).en).join(", ")}.`);
      fr.push(`Ce qui sort de cette machine : ${data.map(d => (DATA_WORDS[d] as T2).fr).join(", ")}.`);
    }
    out.en.push(`- ${en.join(" ")}`);
    out.fr.push(`- ${fr.join(" ")}`);
  }
  return out;
}

/**
 * The check of a part's step: its first proof, and each other proof that names a need (`"need:<id>"` in its arguments,
 * resolved to the bound provider): `all { of }` when that makes more than one. A part that depends on a need says so
 * in a proof (`model { mind: "need:mind" }`): when the provider changes, its step is to do again even if its first proof
 * (the engine's marker of an earlier apply) still holds. `raw`: the part's proofs as the chart writes them; `bound`:
 * resolves one with the release's bindings.
 */
function stepCheck(raw: Check[] | undefined, bound: (k: Check) => Check | undefined): Check | undefined {
  return allOf((raw ?? []).filter((k, i) => i === 0 || checkNeedRefs(k).length > 0).map(bound).filter((k): k is Check => !!k));
}

export interface ChartQuestsOptions {
  /** The branch the quests join (default "core"). */
  branch?: string;
  /** The owner's values (the release's); defaults fill the rest. */
  values?: Record<string, unknown>;
  /** The charts installed on this machine, id → version. */
  installed?: Installed;
  /** The act the quests sit in (default 2). */
  act?: number;
  /** The owner asked to remove it: the remove quest is part of the fragment. */
  removing?: boolean;
  /** The release went back to this version of the chart (`alta rollback`) from the version `from`: the rollback quest
   *  is part of the fragment. */
  rollback?: { from: string };
  /** The bindings of its needs (the release's, or computed by the caller); absent: `bind(chart, world, host)`. */
  bindings?: Record<string, Binding>;
  /** The player's defaults and connected providers, when `bindings` is absent. */
  world?: World;
  host?: Host;
  /** Does this chart carry a provider's alive proof and repairs (see expandChart)? */
  carries?: (provider: string) => boolean;
  /** The runtime the chart is bound to (names it in a generated step; see expandChart). */
  runtime?: string;
  /** What a value's `from` reads (the engine's answers, the owner profile): such a value is answered at the consent. */
  sources?: ValueSources;
  /** The machine's repair policy (`repair` in system.toml, `auto` when absent): the consent says what runs by itself. */
  repairPolicy?: RepairPolicy;
  /**
   * How a need or value answered with no question offers its "change": `words` (default) writes "· change" in its
   * hint and in the consent's binding lines (`alta template`, a text renderer); `control` leaves the words out, for an
   * interface that draws a Change button on the done step (the game, <alta-journey>; docs/ui/COMPONENTS.md).
   */
  change?: "words" | "control";
}

/** The title of a need step, by kind. */
export const NEED_TITLE: Readonly<Record<NeedKind, T2>> = {
  mind: t("The mind it thinks with", "L'esprit avec lequel il pense"),
  channel: t("How it sends its messages", "Comment il envoie ses messages"),
  browser: t("The browser it uses", "Le navigateur qu'il utilise"),
  embeddings: t("How it indexes its memory", "Comment il indexe sa mémoire"),
};

/** One provider in a need step's words: "Thinks with the Claude subscription". */
function providerLine(p: Provider): T2 {
  const ph = p.phrase as T2;
  const base = p.kind === "mind" ? t(`Thinks with ${ph.en}`, `Pense avec ${ph.fr}`)
    : p.kind === "channel" ? t(`Sends its messages ${ph.en}`, `Envoie ses messages ${ph.fr}`)
    : p.kind === "embeddings" ? t(`Indexes its memory ${ph.en}`, `Indexe sa mémoire ${ph.fr}`) : t(`Uses ${ph.en}`, `Utilise ${ph.fr}`);
  const c = p.consent as T2 | undefined;
  return c ? t(`${base.en}. ${c.en}`, `${base.fr}. ${c.fr}`) : base;
}

/** Is a binding answered with no question (rules 0, 3, 4, 4b of `bind`)? Rules 5 and 6 ask, preselected. */
export const answeredBinding = (b: Binding): boolean => (b.status === "bound" || b.status === "connect") && (b.rule === 0 || b.rule === 3 || b.rule === 4 || b.rule === "4b");

/**
 * The need step `need-<id>` (RFC 0003 §2): a choice whose ids are provider ids, words and resources from the provider
 * table. Answered with no question, it shows the binding and "change" when there is another candidate; asked, the
 * preselected provider comes first and is the recommended one. Proven by `chart { id, need }`.
 */
export function needStep(chartId: string, b: Binding, words = true): Step | undefined {
  if (b.status === "unmet" || b.status === "skip" || !b.candidates.length) return undefined;
  const answered = answeredBinding(b);
  // The provider it goes with first, answered or proposed (`recommended`): a page reads the answer as the first choice
  // of a step that recommends none (ui-core `releaseAnswerOf`). Its "change" stays after Ready: the answer then goes
  // through a new revision (changePlan), never rewritten in place.
  const ids = b.provider ? [b.provider, ...b.candidates.filter(x => x !== b.provider)] : b.candidates;
  const choices = ids.map(id => {
    const p = provider(id)!;
    return { id, label: p.label, hint: providerLine(p), ...(p.resources ? { resources: p.resources } : {}), ...(!answered && id === b.provider ? { recommended: true } : {}) };
  });
  const why = (needsOf({ needs: { [b.need]: { kind: b.kind } } })[b.need]?.why ?? NEED_TITLE[b.kind]) as T2;
  const chosen = provider(b.provider);
  const more = words && b.candidates.length > 1;
  const hint = answered && chosen
    ? t(`${providerLine(chosen).en}${more ? " · change" : ""}`, `${providerLine(chosen).fr}${more ? " · changer" : ""}`)
    : why;
  return { id: `need-${b.need}`, kind: "choice", title: NEED_TITLE[b.kind], hint, choices, check: { type: "chart", id: chartId, need: b.need } } as Step;
}

/** How a value reads once answered: "Timezone: Europe/Paris". */
function valueWords(v: Value, x: unknown): T2 {
  const l = v.label as T2;
  if (v.kind === "boolean") return x === true || x === "true" ? t(`${l.en}: yes`, `${l.fr} : oui`) : t(`${l.en}: no`, `${l.fr} : non`);
  const c = v.kind === "choice" ? (v.choices ?? []).find(o => o.id === x)?.label as T2 | undefined : undefined;
  return t(`${l.en}: ${c?.en ?? String(x)}`, `${l.fr} : ${c?.fr ?? String(x)}`);
}

/**
 * The value step `value-<id>` (RFC 0003 §2): a choice for a choice or a boolean value, else an action with no `run`
 * and one input; the answer goes to the release (`saves: "values.<id>"`), proven by `chart { id, value }`. `given`:
 * the answer already there (the release's, or what `from` fills): the step then shows it with "change".
 */
export function valueStep(chartId: string, id: string, v: Value, given?: unknown, words = true): Step {
  const saves = `values.${id}`;
  const check = { type: "chart", id: chartId, value: id } as Check;
  const answered = given !== undefined && given !== "";
  const hint = answered ? (() => { const w = valueWords(v, given); return words ? t(`${w.en} · change`, `${w.fr} · changer`) : w; })() : v.hint as T2 | undefined;
  const base = { id: `value-${id}`, title: v.label, ...(hint ? { hint } : {}), saves, check };
  if (v.kind === "choice") return { ...base, kind: "choice", choices: v.choices } as Step;
  if (v.kind === "boolean") return { ...base, kind: "choice", choices: [{ id: "true", label: t("Yes", "Oui") }, { id: "false", label: t("No", "Non") }] } as Step;
  const input = { ...valueInput(id, v), saves, ...(answered ? { default: given } : v.default !== undefined ? { default: v.default } : {}) } as unknown as Input;
  return { ...base, kind: "action", inputs: [input] } as Step;
}

/**
 * What a generated install step comes with (RFC 0003 §4): the selector of `from` that renders it. `consent` (the
 * consent and the `requires-<chart>` steps), `part:<id>`, `need:<id>` (its step, its provider's sign-ins and sites, its
 * bind into the runtime), `value:<id>` (its step, and `part-main` when the main agent's name references it),
 * `signin:<id>` (a sign-in of the chart's own `signins`), `ready` (every `ready-<n>`).
 */
export type FromSelector = "consent" | "ready" | `part:${string}` | `need:${string}` | `value:${string}` | `signin:${string}`;

/** The install steps of a chart in the order of RFC 0003 §3, and for each step id the selector it comes with. */
export interface InstallSteps { steps: Step[]; of: ReadonlyMap<string, FromSelector> }

function installPlan(chart: Chart, o: ChartQuestsOptions) {
  const branch = o.branch ?? "core";
  const bindings = o.bindings ?? bind(chart, o.world ?? {}, o.host);
  const c = expandChart(chart, bindings, { carries: o.carries, runtime: o.runtime });
  // What `from` fills is answered at the consent; the release's own values come over it.
  const given = { ...prefilled(chart.values as never, o.sources), ...(o.values ?? {}) };
  const chosen = withBindings(withDefaults(c.values as never, given), bindings);
  const installed = o.installed ?? {};
  const title = c.title as T2;
  const steps: Step[] = [];
  const of = new Map<string, FromSelector>();
  // The selector the steps pushed now come with (a need's sign-ins and bind come with the need).
  let owner: FromSelector = "consent";

  // 1. What this asks for: one step the owner agrees to.
  const asks: string[] = [];
  if (c.agents?.length) asks.push(`${c.agents.length} agent(s): ${c.agents.map(a => (a.name as T2).en).join(", ")}`);
  const signins = Object.entries(c.signins ?? {}).filter(([, s]) => holds(s.when, chosen));
  const sites = Object.values(bindings).flatMap(siteSignins);
  if (signins.length + sites.length) asks.push(`${signins.length + sites.length} sign-in(s)`);
  if (c.services?.length) asks.push(`${c.services.length} service(s)`);
  const fr: string[] = [];
  if (c.agents?.length) fr.push(`${c.agents.length} agent(s) : ${c.agents.map(a => (a.name as T2).fr).join(", ")}`);
  if (signins.length + sites.length) fr.push(`${signins.length + sites.length} connexion(s)`);
  if (c.services?.length) fr.push(`${c.services.length} service(s)`);
  const net = networkLines(c, chosen);
  // The parts this install applies here (the same list the part steps come from, below): the risk names only those
  // (a part another host runs, such as `base` on a hosted world, is never listed).
  const applied = partOrder({ ...chart, parts: withMainPart(chart) }, chosen, o.host);
  const appliedIds = new Set(applied.map(p => p.id));
  const risk = riskLines(riskOf({ ...chart, parts: (chart.parts ?? []).filter(p => appliedIds.has(p.id)) }, {}, bindingIds(bindings)));
  // Reuse is never invisible: one line per need says which provider it goes with, and "change" when there is a choice.
  const words = o.change !== "control";
  const bound = bindingLines(title, bindings, words);
  const needEn = bound.en.length ? `\n\n${bound.en.join("\n")}` : "", needFr = bound.fr.length ? `\n\n${bound.fr.join("\n")}` : "";
  // What the chart repairs by itself and reports, and what is always asked (RFC 0004 section 5c).
  const fix = repairLines(repairPlan(c, o.repairPolicy ?? "auto"));
  const fixEn = fix.en.length ? `\n\n${fix.en.join("\n")}` : "", fixFr = fix.fr.length ? `\n\n${fix.fr.join("\n")}` : "";
  const netEn = `${needEn}\n\n${risk.en.join("\n")}${net.en.length ? `\n\n${net.en.join("\n")}` : ""}${fixEn}`, netFr = `${needFr}\n\n${risk.fr.join("\n")}${net.fr.length ? `\n\n${net.fr.join("\n")}` : ""}${fixFr}`;
  const placed = new Set<string>();
  // Each step says, as served, the selector it comes with (`selector`): what a `from` and a guide's `only` name.
  const push = (st: Step) => { if (placed.has(st.id)) return; placed.add(st.id); of.set(st.id, owner); steps.push({ ...st, selector: owner } as Step); };
  push({
    id: "consent", kind: "choice",
    title: t("What this asks for", "Ce que ça demande"),
    hint: t(`${title.en} asks for: ${asks.join("; ") || "nothing on this machine"}. Each change shows its own card before it runs.${netEn}`,
      `${title.fr} demande : ${fr.join(" ; ") || "rien sur cette machine"}. Chaque changement montre sa propre carte avant de tourner.${netFr}`),
    choices: [{ id: "agree", label: t("I agree", "Je suis d'accord") }],
    // The release is written at the consent (RFC 0003 §7): its record is the proof the owner agreed.
    check: { type: "chart", id: c.id },
  } as Step);

  // 2. Charts required first.
  for (const r of c.requires?.charts ?? []) {
    if (r.optional || (installed[r.id] && satisfies(installed[r.id], r.version ?? ">=0.0.0"))) continue;
    push({ id: `requires-${r.id}`, kind: "check", title: t(`Install ${r.id} first`, `Installer ${r.id} d'abord`), check: { type: "chart", id: r.id, ...(r.version ? { version: r.version } : {}) } } as Step);
  }

  // 3. The parts in install order; right before each, the steps it waits for that are not placed yet (RFC 0003 §3):
  // its needs (the need step, the provider's sign-ins and sites, the bind into the runtime), its own sign-ins, the
  // values its arguments name. Then what is left, in the chart's order; then the ready proofs.
  const expanded = new Map((c.parts ?? []).map(p => [p.id, p]));
  const platforms = (c.support?.platforms ?? []).map(x => x.os);
  const partStep = (p: ChartPart) => {
    const args = resolveRefs(p.args as Record<string, unknown>, chosen);
    if (p.do === "agent.create" || p.do === "agent.archive" || p.do === "skill.install") args.chart = c.id;
    // With no host known, a part that exists only on some hosts or systems says so on its step.
    const exOs = EXECUTORS.find(e => e.id === p.do)?.os ?? [];
    const narrower = !o.host && platforms.length > 0 && platforms.some(x => !exOs.includes(x));
    return { id: `part-${p.id}`, kind: "action", title: partTitle(p, args), ...(p.host && !o.host ? { host: p.host } : {}), ...(narrower ? { os: platforms.filter(x => exOs.includes(x)) } : {}),
      run: { do: p.do, args }, ...(checkOf(p) ? { check: checkOf(p) } : {}) } as Step;
  };
  // A part of the chart: its first proof and those that name a need; a generated part (bind, main): its proof.
  const ownParts = new Map(withMainPart(chart).map(x => [x.id, x]));
  const checkOf = (p: ChartPart): Check | undefined => stepCheck(ownParts.get(p.id)?.proof ?? p.proof, k => boundProof(chart, bindings, k));
  const ownSignins = new Map(signins);
  const chartSignins = new Set(Object.keys(chart.signins ?? {}));
  const placeSignin = (id: string) => {
    const s = ownSignins.get(id);
    if (!s || placed.has(`signin-${id}`)) return;
    for (const r of s.requires ?? []) if (r.startsWith("signin:")) placeSignin(r.slice(7));
    const args = resolveRefs(s.args as Record<string, unknown>, chosen);
    const asked = askedInputs(s.use, args);
    const before = owner;
    // A sign-in of the chart's own comes with itself; a provider's, with the need it is bound for.
    if (chartSignins.has(id)) owner = `signin:${id}`;
    else if (!owner.startsWith("need:")) {
      const n = Object.values(bindings).find(b => (provider(b.provider)?.signins ?? []).some(ps => ps.id === id))?.need;
      owner = n !== undefined ? `need:${n}` : `signin:${id}`;
    }
    push({
      // A chart's own sign-in says what it connects, its `why` under it; a provider's sign-in keeps its row's words.
      id: `signin-${id}`, kind: "action",
      ...(chartSignins.has(id) ? { title: signinTitle(s.use, s.args ?? {}, id), ...(s.why ? { hint: s.why as T2 } : {}) } : { title: (s.why as T2) ?? t(`Sign in: ${id}`, `Connexion : ${id}`) }),
      ...(asked.inputs.length ? { inputs: asked.inputs } : {}),
      run: { do: s.use, args: { ...args, ...asked.args } }, check: s.proof,
    } as Step);
    owner = before;
  };
  const placeNeed = (n: string) => {
    const b = bindings[n];
    if (!b || placed.has(`need-${n}`)) return;
    const st = needStep(c.id, b, words);
    if (!st) return;
    const before = owner;
    owner = `need:${n}`;
    push(st);
    // The provider's sign-ins (when it must be connected), then the sites of a browser, then the bind into the runtime.
    if (connects(b)) for (const ps of provider(b.provider)?.signins ?? []) placeSignin(ps.id);
    // The sites of a browser need: the owner signs in to each one in the bound browser, by hand (`human: external`:
    // the password goes to the site only). No read-only check sees a browser session yet: the owner's word proves it.
    for (const x of siteSignins(b)) push({ id: `signin-${x.id}`, kind: "manual", human: "external", title: x.title, hint: x.hint } as Step);
    const bp = expanded.get(bindPartId(n));
    if (bp && bp.do === "runtime.bind") push(partStep(bp));
    owner = before;
  };
  const values = (chart.values ?? {}) as Record<string, Value>;
  const placeValue = (id: string) => {
    const v = values[id];
    if (!v || placed.has(`value-${id}`)) return;
    owner = `value:${id}`;
    push(valueStep(c.id, id, v, given[id], words));
  };
  // The part `main` of a system chart comes with the value its name references (RFC 0003 §4); with a literal name,
  // with the consent.
  const mainRef = chart.kind === "system" ? refOf(chart.main?.name) : undefined;
  const partOwner = (id: string): FromSelector => id !== MAIN_PART_ID || (chart.parts ?? []).some(p => p.id === id) ? `part:${id}`
    : mainRef !== undefined && Object.hasOwn(values, mainRef) ? `value:${mainRef}` : "consent";
  const bindIds = new Set(Object.keys(bindings).map(bindPartId));
  // The generated part `main` takes its place among the chart's parts, its value step right before it (RFC 0003 §8).
  for (const p of applied) {
    const refs = partRefs(chart, p);
    for (const n of refs.needs) placeNeed(n);
    for (const r of p.requires ?? []) if (r.startsWith("signin:")) placeSignin(r.slice(7));
    for (const v of refs.values) placeValue(v);
    const e = expanded.get(p.id);
    if (e && !bindIds.has(e.id)) { owner = partOwner(e.id); push(partStep(e)); }
  }
  for (const n of Object.keys(needsOf(chart))) placeNeed(n);
  for (const id of Object.keys(values)) placeValue(id);
  for (const [id] of signins) placeSignin(id);

  // 5. Ready: one check per proof; a chart with none is ready once installed.
  const ready = (c.proofs?.ready ?? []).filter(x => !("when" in (x as object)) || holds((x as { when?: never }).when, chosen));
  owner = "ready";
  (ready.length ? ready : [{ type: "chart", id: c.id }]).forEach((k, i) =>
    push({ id: `ready-${i + 1}`, kind: "check", title: t(`${title.en} works`, `${title.fr} marche`), check: k } as Step));
  return { branch, c, chosen, title, steps, of };
}

/** The install steps of a chart and the `from` selector each one comes with (RFC 0003 §3, §4). */
export function installSteps(chart: Chart, o: ChartQuestsOptions = {}): InstallSteps {
  const { steps, of } = installPlan(chart, o);
  return { steps, of };
}

/** A step of the plan of a provider change: `again` when the current revision has it with another run or proof. */
export interface ChangeStep { id: string; title: T2; again: boolean }
/**
 * The plan of a new revision that binds a need to another provider after the release is Ready (alta-chart §14, "A
 * provider changed after Ready"): the same version, files and values, other bindings. `line`: the consent line of the
 * new binding. `steps`: each step that runs something (a part, a sign-in, the bind into the runtime) whose run or proof
 * is not the same with the new bindings (`again`: its proof names the need, `part { inputs }` or `model { mind }`), or
 * that the new provider brings (its sign-ins). `widens`: what the new binding adds to what leaves the machine (§8,
 * "Widening"), and `services` those services. Pure: nothing is written, nothing runs.
 */
export interface ChangePlan { need: string; from?: string; to: string; line: T2; steps: ChangeStep[]; widens: string[]; services: ExternalService[] }

export function changePlan(chart: Chart, o: ChartQuestsOptions & { bindings: Record<string, Binding> }, next: Record<string, Binding>, need: string): ChangePlan {
  const same = (st: Step) => canonicalJson({ run: st.run ?? null, check: st.check ?? null });
  const before = new Map(installPlan(chart, o).steps.map(st => [st.id, same(st)]));
  const after = installPlan(chart, { ...o, bindings: next });
  const steps = after.steps.filter(st => st.run && st.id !== `need-${need}` && before.get(st.id) !== same(st))
    .map(st => ({ id: st.id, title: st.title as T2, again: before.has(st.id) }));
  const given = { ...prefilled(chart.values as never, o.sources), ...(o.values ?? {}) };
  const services = (b: Record<string, Binding>) => servicesFor(chart, withBindings(withDefaults(chart.values as never, given), b));
  const was = services(o.bindings), now = services(next);
  const title = chart.title as T2, w = bindingWords(next[need]) as T2;
  return {
    need, ...(o.bindings[need]?.provider ? { from: o.bindings[need].provider } : {}), to: String(next[need]?.provider ?? ""),
    line: t(`${title.en} ${w.en}`, `${title.fr} ${w.fr}`), steps,
    widens: externalWidenings({ external: { services: was } }, { external: { services: now } }),
    services: now.filter(x => !was.some(y => canonicalJson(y) === canonicalJson(x))),
  };
}

/**
 * The chart whose generated install quest a uid names (`core.<chart>.install`, the branch the server renders installs
 * in), or undefined. A guide may play it for any chart of the server's catalog, installed or not: the client asks for it
 * (GET /api/game?install=<chart>) and the server renders it, its consent first (alta-onboarding-0.3, "A chart's install").
 */
export function installQuestChart(uid: unknown): string | undefined {
  const m = typeof uid === "string" ? /^core\.([a-z0-9][a-z0-9-]{0,63})\.install$/.exec(uid) : null;
  return m ? m[1] : undefined;
}

/** The install and remove quests of a chart, as an alta.quests/0.3 fragment. */
export function chartToQuests(chart: Chart, o: ChartQuestsOptions = {}): QuestFragment {
  const { branch, c, chosen, title, steps } = installPlan(chart, o);
  const uid = (what: string) => `${branch}.${c.id}.${what}`;

  const install: QuestDef = {
    id: `${c.id}-install`, uid: uid("install"), act: o.act ?? 2, giver: "operator",
    title: t(`Install ${title.en}`, `Installer ${title.fr}`), summary: c.summary as T2, reward: { xp: 40 }, steps,
  } as QuestDef;

  // The removal: each part's inverse, in reverse order.
  const undo: Step[] = [];
  for (const p of [...partOrder(c, chosen, o.host)].reverse()) {
    const inv = INVERSE[p.do];
    if (!inv || p.undo === "none") continue;
    const args = resolveRefs(p.args as Record<string, unknown>, chosen);
    if (inv === "agent.archive") args.chart = c.id;
    undo.push({ id: `undo-${p.id}`, kind: "action", title: partTitle(p, args, true), run: { do: inv, args } } as Step);
  }
  const quests = [install];
  if (o.rollback) quests.push({
    id: `${c.id}-rollback`, uid: uid("rollback"), act: o.act ?? 2, giver: "operator", requires: [uid("install")],
    title: t(`Go back to ${title.en} ${c.version}`, `Revenir à ${title.fr} ${c.version}`),
    summary: t(`From ${o.rollback.from} back to ${c.version}: each part runs again as this version has it. What it replaces goes to the archive, never deleted.`,
      `De ${o.rollback.from} à ${c.version} : chaque partie tourne à nouveau comme cette version l'a. Ce qu'elle remplace part aux archives, jamais effacé.`),
    reward: { xp: 0 },
    steps: [{
      id: "consent", kind: "choice", title: t("Go back to this version", "Revenir à cette version"),
      hint: t(`${title.en} goes back from ${o.rollback.from} to ${c.version}. Each change shows its own card before it runs.`,
        `${title.fr} revient de ${o.rollback.from} à ${c.version}. Chaque changement montre sa propre carte avant de tourner.`),
      choices: [{ id: "agree", label: t("I agree", "Je suis d'accord") }],
    } as Step, ...steps.filter(s => s.id !== "consent")],
  } as QuestDef);
  if (o.removing && undo.length) quests.push({
    id: `${c.id}-remove`, uid: uid("remove"), act: o.act ?? 2, giver: "operator", requires: [uid("install")],
    title: t(`Remove ${title.en}`, `Retirer ${title.fr}`),
    summary: t("Each change is undone, the newest first. What it made goes to the archive, never deleted.", "Chaque changement est défait, le plus récent d'abord. Ce qu'il a créé part aux archives, jamais effacé."),
    reward: { xp: 0 }, steps: undo,
  } as QuestDef);
  return { schema: "alta.quests/0.3", branch, quests } as QuestFragment;
}

// ---------------------------------------------------------------- a quest that renders a chart: `from` (RFC 0003 §4)

/** The selectors a `from` names; `consent` when the quest carries the chart's consent (rule `quest.from-order`). */
export function fromSelectors(f: QuestFrom, consent: boolean): Set<FromSelector> {
  const out = new Set<FromSelector>(consent ? ["consent"] : []);
  for (const id of f.parts ?? []) out.add(`part:${id}`);
  for (const id of f.needs ?? []) out.add(`need:${id}`);
  for (const id of f.values ?? []) out.add(`value:${id}`);
  for (const id of f.signins ?? []) out.add(`signin:${id}`);
  if (f.ready === true) out.add("ready");
  return out;
}

/** The words a `from` quest may give a generated step, and a choice or an input of it. */
export const FROM_WORD_KEYS = ["id", "title", "hint", "ask", "choices", "inputs"] as const;
export const FROM_ITEM_KEYS = ["id", "label", "hint"] as const;

type Words = { title?: unknown; hint?: unknown; ask?: unknown; choices?: unknown; inputs?: unknown };
type ItemWords = { id?: unknown; label?: unknown; hint?: unknown };
const itemWords = <T extends { id: string; label?: unknown; hint?: unknown }>(items: T[] | null | undefined, given: unknown): T[] | null | undefined => {
  if (!items || !Array.isArray(given)) return items;
  return items.map(x => {
    const w = (given as ItemWords[]).find(g => g?.id === x.id);
    return w ? { ...x, ...(w.label !== undefined ? { label: w.label } : {}), ...(w.hint !== undefined ? { hint: w.hint } : {}) } : x;
  });
};

/**
 * A generated step with the words a quest gives it (RFC 0003 §4, the text replacement of alta-chart §15): its title,
 * hint and ask, the label and hint of its choices and inputs, by id. Never anything else; the consent keeps its hint.
 */
export function withWords(st: Step, w: Words | undefined): Step {
  if (!w) return st;
  return {
    ...st,
    ...(w.title !== undefined ? { title: w.title } : {}),
    ...(w.hint !== undefined && st.id !== "consent" ? { hint: w.hint } : {}),
    ...(w.ask !== undefined ? { ask: w.ask } : {}),
    ...(st.choices ? { choices: itemWords(st.choices as Choice[], w.choices) } : {}),
    ...(st.inputs ? { inputs: itemWords(st.inputs as (Input & { id: string })[], w.inputs) } : {}),
  } as Step;
}

/**
 * A quest with `from`, rendered (RFC 0003 §4): its own steps first (those whose id is not a generated id), then the
 * generated steps of what `from` names, in the chart's order, with the words the quest gives them. `consent`: this
 * quest carries the chart's consent. A chart that cannot be installed here gives no generated step: the quest says why
 * (`fromBlocked`), never done.
 */
export function renderFrom(q: QuestDef, chart: Chart, o: ChartQuestsOptions & { consent?: boolean } = {}): QuestDef {
  const f = q.from as QuestFrom;
  const own = q.steps.filter(s => !isGeneratedStepId(s.id));
  const words = new Map(q.steps.filter(s => isGeneratedStepId(s.id)).map(s => [s.id, s as Words]));
  const { from: _f, fromBlocked: _b, ...rest } = q;
  const bindings = o.bindings ?? bind(chart, o.world ?? {}, o.host);
  const here = o.host ? installability(chart, o.host, o.world) : { ok: true as const };
  const unmet = Object.values(bindings).find(b => b.status === "unmet");
  const blocked = !here.ok ? { reason: here.reason, detail: here.detail }
    : unmet ? { reason: "NeedUnmet", detail: (unmet.reason as T2 | undefined)?.en ?? unmet.need } : undefined;
  if (blocked) return { ...rest, from: f, steps: own, fromBlocked: blocked } as QuestDef;
  const plan = installSteps(chart, { ...o, bindings });
  const want = fromSelectors(f, !!o.consent);
  const generated = plan.steps.filter(s => want.has(plan.of.get(s.id)!)).map(s => withWords(s, words.get(s.id)));
  return { ...rest, from: f, steps: [...own, ...generated] } as QuestDef;
}
