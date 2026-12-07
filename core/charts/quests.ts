/**
 * How the game renders a chart. The game is one renderer of a release among others (`alta status`, a dashboard): a
 * chart knows nothing of quests. This file is the only place where chart words become game words (GAME_RENDERING),
 * as a pure function of the chart, the machine and the release; the game plays what it returns like any other
 * alta.quests/0.3 fragment.
 *
 *   <branch>.<chart>.install   consent, charts required first, sign-ins, parts, then the ready proofs
 *   <branch>.<chart>.remove    each part's undo in reverse order, when its executor has one
 *   <branch>.<chart>.rollback  after `alta rollback`: the parts and proofs of the revision gone back to
 *
 * The owner's values are given at admission (the install dialog, `alta install --values`, POST /api/charts/install)
 * and kept in the release record; references `"$<id>"` are resolved here into literal arguments, so a plan card always
 * shows what will run. A sign-in's secret or one-time arguments (a token, a pairing code) become inputs of its step,
 * never a value. No I/O.
 */

import type { Host } from "../platform/platform";
import { supports } from "../platform/platform";
import { missing as missingResources, type Resources } from "../platform/resources";
import type { Check, Input, QuestDef, QuestFragment, Step } from "../quests/standard";
import { EXECUTORS, paramKind, type ParamSpec } from "../runs/executors";
import { type Chart, type ChartPart, partOrder } from "./chart";
import type { ConditionReason } from "./conditions";
import { DATA_WORDS, LOCALITIES, LOCALITY_WORDS, localityOf, servicesFor, type Locality } from "./external";
import { riskLines, riskOf } from "./risk";
import { bind, bindingLines, needsOf, siteSignins, type Binding, type World } from "./needs";
import { bindingIds, expandChart, withBindings } from "./bindings";
import { satisfies } from "./semver";
import { holds, resolveRefs, withDefaults } from "./values";

/** Chart words → the game's words (what the docs page "How the game renders a chart" lists). */
export const GAME_RENDERING = [
  { chart: "release (install)", game: "quest", how: "<branch>.<chart>.install: the owner's yes, then the charts required, sign-ins, parts and proofs, in order" },
  { chart: "uninstall", game: "quest", how: "<branch>.<chart>.remove: each part's undo, in reverse order" },
  { chart: "rollback", game: "quest", how: "<branch>.<chart>.rollback: the owner's yes, then the parts and proofs of the revision gone back to" },
  { chart: "part", game: "quest step", how: "an action step: its executor's plan card, then the owner's yes" },
  { chart: "sign-in", game: "quest step", how: "an action step that asks the secret or the code at its step, never as a value" },
  { chart: "proof", game: "achievement", how: "a check step that turns green when the proof holds" },
  { chart: "requires", game: "talent tree", how: "a check step per chart required: the tree shows what unlocks what" },
  { chart: "capability", game: "skill", how: "what the chart lets the agents do, shown as a skill once its proofs hold" },
  { chart: "locality, services", game: "a line and a list on the consent step", how: "how much it needs the network, then each online service that applies: why, account or not, what leaves the machine" },
  { chart: "need", game: "a line on the consent step, then sign-in steps", how: "which provider each need is bound to (\"will think with your Claude subscription · change\"), then the provider's sign-ins when it is not connected yet, or one sign-in step per site of a browser; a mind signed in to is then bound into the runtime (\"Connect {runtime} to your Claude subscription\", the runtime named by its manifest title)" },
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
function partTitle(p: ChartPart, args: Record<string, unknown>, undo = false): T2 {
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

/** Inputs a sign-in's step asks at that moment: the executor's secret and one-time arguments the chart cannot write. */
function askedInputs(exId: string, given: Record<string, unknown>): { inputs: Input[]; args: Record<string, unknown> } {
  const spec = EXECUTORS.find(e => e.id === exId)?.args ?? {};
  const inputs: Input[] = [], args: Record<string, unknown> = {};
  for (const [k, s] of Object.entries(spec) as [string, ParamSpec][]) {
    if (given[k] !== undefined) continue;
    if (exId === "signin.cli" && k === "token" && given.flow !== "secret") continue; // only the secret flow takes one
    const kind = paramKind(s);
    const optional = (s as { required?: boolean }).required === false;
    if (kind === "secret") inputs.push({ id: k, kind: "secret", ...(optional ? { required: false } : {}), label: t("Paste it here (sent to your machine only, never kept)", "Colle-le ici (envoyé à ta machine seulement, jamais gardé)") } as Input);
    else if (optional) continue;
    else if (/^(code|token|key|password)$/.test(k)) {
      const o = s as { max?: number; pattern?: string };
      inputs.push({ id: k, kind: "text", ...(o.max ? { max: o.max } : {}), ...(o.pattern ? { pattern: o.pattern } : {}), label: t("The code you received", "Le code que tu as reçu") } as Input);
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
      en.push(`What leaves your machine: ${data.map(d => (DATA_WORDS[d] as T2).en).join(", ")}.`);
      fr.push(`Ce qui sort de ta machine : ${data.map(d => (DATA_WORDS[d] as T2).fr).join(", ")}.`);
    }
    out.en.push(`- ${en.join(" ")}`);
    out.fr.push(`- ${fr.join(" ")}`);
  }
  return out;
}

const proofOf = (list: Check[] | undefined): Check | undefined => (list && list.length ? list[0] : undefined);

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
}

/** The install and remove quests of a chart, as an alta.quests/0.3 fragment. */
export function chartToQuests(chart: Chart, o: ChartQuestsOptions = {}): QuestFragment {
  const branch = o.branch ?? "core";
  const bindings = o.bindings ?? bind(chart, o.world ?? {}, o.host);
  const c = expandChart(chart, bindings, { carries: o.carries, runtime: o.runtime });
  const chosen = withBindings(withDefaults(c.values as never, o.values ?? {}), bindings);
  const installed = o.installed ?? {};
  const title = c.title as T2;
  const uid = (what: string) => `${branch}.${c.id}.${what}`;
  const steps: Step[] = [];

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
  const risk = riskLines(riskOf(chart, {}, bindingIds(bindings)));
  // Reuse is never invisible: one line per need says which provider it goes with, and "change" when there is a choice.
  const bound = bindingLines(title, bindings);
  const needEn = bound.en.length ? `\n\n${bound.en.join("\n")}` : "", needFr = bound.fr.length ? `\n\n${bound.fr.join("\n")}` : "";
  const netEn = `${needEn}\n\n${risk.en.join("\n")}${net.en.length ? `\n\n${net.en.join("\n")}` : ""}`, netFr = `${needFr}\n\n${risk.fr.join("\n")}${net.fr.length ? `\n\n${net.fr.join("\n")}` : ""}`;
  steps.push({
    id: "consent", kind: "choice",
    title: t("What this asks for", "Ce que ça demande"),
    hint: t(`${title.en} asks for: ${asks.join("; ") || "nothing on your machine"}. Each change shows its own card before it runs.${netEn}`,
      `${title.fr} demande : ${fr.join(" ; ") || "rien sur ta machine"}. Chaque changement montre sa propre carte avant de tourner.${netFr}`),
    choices: [{ id: "agree", label: t("I agree", "Je suis d'accord") }],
  } as Step);

  // 2. Charts required first.
  for (const r of c.requires?.charts ?? []) {
    if (r.optional || (installed[r.id] && satisfies(installed[r.id], r.version ?? ">=0.0.0"))) continue;
    steps.push({ id: `requires-${r.id}`, kind: "check", title: t(`Install ${r.id} first`, `Installe ${r.id} d'abord`), check: { type: "chart", id: r.id, ...(r.version ? { version: r.version } : {}) } } as Step);
  }

  // 3. Sign-ins, in the order of their `requires`.
  for (const [id, s] of signins) {
    const given = resolveRefs(s.args as Record<string, unknown>, chosen);
    const asked = askedInputs(s.use, given);
    steps.push({
      id: `signin-${id}`, kind: "action", title: (s.why as T2) ?? t(`Sign in: ${id}`, `Connexion : ${id}`),
      ...(asked.inputs.length ? { inputs: asked.inputs } : {}),
      run: { do: s.use, args: { ...given, ...asked.args } }, check: s.proof,
    } as Step);
  }

  // 3b. The sites of a browser need: the owner signs in to each one in the bound browser, by hand (`human: external`:
  // the password goes to the site only). No read-only check sees a browser session yet: the owner's word proves it.
  for (const s of sites) steps.push({ id: `signin-${s.id}`, kind: "manual", human: "external", title: s.title, hint: s.hint } as Step);

  // 4. Parts, `requires` first.
  for (const p of partOrder(c, chosen)) {
    const args = resolveRefs(p.args as Record<string, unknown>, chosen);
    if (p.do === "agent.create" || p.do === "agent.archive") args.chart = c.id;
    steps.push({ id: `part-${p.id}`, kind: "action", title: partTitle(p, args), run: { do: p.do, args }, ...(proofOf(p.proof) ? { check: proofOf(p.proof) } : {}) } as Step);
  }

  // 5. Ready: one check per proof; a chart with none is ready once installed.
  const ready = (c.proofs?.ready ?? []).filter(x => !("when" in (x as object)) || holds((x as { when?: never }).when, chosen));
  (ready.length ? ready : [{ type: "chart", id: c.id }]).forEach((k, i) =>
    steps.push({ id: `ready-${i + 1}`, kind: "check", title: t(`${title.en} works`, `${title.fr} marche`), check: k } as Step));

  const install: QuestDef = {
    id: `${c.id}-install`, uid: uid("install"), act: o.act ?? 2, giver: "operator",
    title: t(`Install ${title.en}`, `Installer ${title.fr}`), summary: c.summary as T2, reward: { xp: 40 }, steps,
  } as QuestDef;

  // The removal: each part's inverse, in reverse order.
  const undo: Step[] = [];
  for (const p of [...partOrder(c, chosen)].reverse()) {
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
