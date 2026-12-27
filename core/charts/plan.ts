/**
 * The install plan of a chart: what installing, removing or going back does, as ordered steps (core/steps/). A pure
 * function of the chart, the machine and the release; it knows nothing of who shows it. An app renders the plan in
 * its own words: an app as its own sections, a dashboard as tasks, `alta template` as a list.
 *
 *   install   consent, charts required first, then the parts in install order, each preceded by the need, sign-in
 *             and value steps it waits for (RFC 0003 §3), then the ready proofs
 *   remove    each part's undo in reverse order, when its executor has one
 *   rollback  after `alta rollback`: its own consent, then the parts and proofs of the revision gone back to
 *
 * The owner's values are given at admission (the install dialog, `alta install --values`, POST /api/charts/install) or
 * by the value steps (`value-<id>`), and kept in the release record; references `"$<id>"` are resolved here into
 * literal arguments, so a plan card always shows what will run. A sign-in's secret or one-time arguments (a token, a pairing code) and the account's address become inputs of its step,
 * never a value. No I/O.
 */

import { requiredCharts, type RequiredChart } from "./requires";
import type { FoundFacts, Host } from "../platform/platform";
import { pick, REF_HOSTS, supports } from "../platform/platform";
import { missing as missingResources, type Resources } from "../platform/resources";
import type { Check } from "../steps/checks";
import type { Text } from "../steps/text";
import { checkStep, type Input, type Step } from "../steps/step";
import { EXECUTORS, paramKind, type ParamSpec } from "../runs/executors";
import { signinTool } from "../runs/signin";
import { agentSkills, type Chart, type ChartPart, isContentChart, partOrder } from "./chart";
import type { Value } from "./values";
import type { ConditionReason } from "./conditions";
import { DATA_WORDS, externalWidenings, LOCALITIES, LOCALITY_WORDS, localityOf, servicesFor, type ExternalService, type Locality } from "./external";
import { canonicalJson } from "./catalog";
import { riskLines, riskOf, type Risk } from "./risk";
import { repairLines, repairPlan, type RepairPolicy } from "./repairs";
import { withAsked } from "./asked";
import { bind, bindingLines, bindingWords, checkNeedRefs, factsWords, NEED_WHY, needRefOf, needsOf, NO_PROVIDER, provider, SIGNIN_BROWSER, siteSignins, type Binding, type NeedKind, type Provider, type Setup } from "./needs";
import { allOf, bindingIds, bindPartId, boundProof, connects, expandChart, MAIN_PART_ID, withBindings, withMainPart } from "./bindings";
import { satisfies } from "./semver";
import { RUNTIMES, runtimeById } from "../runtimes/registry";
import { mcpLines, mcpOf, mcpSecrets, type McpServer } from "./mcp";
import { knowledgeLines, type Knowledge } from "./knowledge";
import { personalizeLines } from "./personalize";
import { threadsConsentLines, type ThreadsConsentOptions } from "./threads";
import { ownedByPart, ownedKey } from "./owners";
import { holds, valueUsed, prefilled, fromsOf, refOf, resolveRefs, suggested, valueInput, valueSource, withDefaults, type ValueSources } from "./values";
import { GUEST_VALUE, hostOf } from "../plugins/expand";
import { onMainCheck, runtimeCheck, runtimeName } from "../spaces/spaces";
import { kitById } from "../projects/kits";
import { bundleChosen, bundleReady, isBundle } from "./bundle";

/** The name in the runtime of an automation of a project instance (RFC 0047); a name that has its prefix already stays. */
const projectKey = (space: string | undefined, project: string, key: string) => (key.includes("--") ? key : runtimeName(`${space ?? "default"}@${project}`, key));
/** The checks that read one instance: in a project instance (RFC 0029 §3) they name its space and project. */
const INSTANCE_CHECKS = ["chart", "need", "alta-mcp", "project", "project-kit"];
/** A check of a project instance: `space` and `project` on each check that reads the instance, the runtime name of the
 *  automation an `automation` check reads (an `all`, each of its). */
export function projectCheck<K extends { type?: unknown }>(space: string | undefined, project: string | undefined, k: K): K {
  if (!project || !k || typeof k !== "object") return k;
  const x = k as K & { of?: unknown; space?: unknown; project?: unknown };
  if (x.type === "all" && Array.isArray(x.of)) return { ...x, of: x.of.map(c => projectCheck(space, project, c)) };
  if (x.type === "automation" && typeof (x as { key?: unknown }).key === "string") return { ...x, key: projectKey(space, project, (x as unknown as { key: string }).key) };
  return INSTANCE_CHECKS.includes(String(x.type)) && x.project === undefined ? { ...x, space: space ?? "default", project } : k;
}

type T2 = { en: string; fr: string };
const t = (en: string, fr: string): T2 => ({ en, fr });

/** The title of the step `ready-<n>`: what it does (check the chart), then which check it is when there are several. */
export const readyTitle = (title: { en: string; fr: string }, n: number, of: number) => of > 1
  ? t(`Check ${title.en} (${n} of ${of})`, `Vérifier ${title.fr} (${n} sur ${of})`)
  : t(`Check ${title.en}`, `Vérifier ${title.fr}`);

/** What a machine already has: the installed charts and their versions. */
export type Installed = Record<string, string>;

/**
 * Is this chart a tool the engine installs with the modules that name it (`package.module.packages`), with no part of
 * its own? Added alone it would install nothing (alta-chart-extensions-0.2 §1), so it is refused, with these words.
 */
export const notAlone = (c: unknown): boolean => {
  const o = c as Partial<Chart> | null;
  return o?.kind === "package" && (o.package as { type?: unknown } | undefined)?.type === "alta-module" && !(o.parts ?? []).length;
};
export const NOT_ALONE = t("A tool of other charts: it is installed with the charts that use it, never alone.", "Un outil d'autres charts : il s'installe avec les charts qui l'utilisent, jamais seul.");

/** Can this chart be installed here, and if not, why (a condition reason and one line). `setup`: the owner's setup on this machine (a need no provider fits greys it). */
export function installability(c: Chart, host: Host, setup?: Setup): { ok: true } | { ok: false; reason: ConditionReason; detail: string } {
  // A draft is listed and checked, an announced chart is listed: neither is installed (RFC 0019).
  if (c.status === "draft") return { ok: false, reason: "Draft", detail: "a draft" };
  if (c.status === "soon") return { ok: false, reason: "Soon", detail: "announced, not ready yet" };
  if (notAlone(c)) return { ok: false, reason: "NotAlone", detail: NOT_ALONE.en };
  const s = supports(c.support as never, host);
  if (!s.ok) {
    const reason: ConditionReason = s.reason === "os" ? "OsNotListed" : s.reason === "arch" ? "ArchNotListed" : s.reason === "hosted" ? "HostedNo" : "NeedsMissing";
    return { ok: false, reason, detail: s.detail ?? "not on this machine" };
  }
  const short = missingResources(c.resources as Resources | undefined, host as never);
  if (short.length) return { ok: false, reason: "ResourcesShort", detail: short.map(x => x.key).join(", ") };
  const unmet = Object.values(bind(c, setup ?? {}, host)).find(b => b.status === "unmet");
  if (unmet) return { ok: false, reason: "NeedUnmet", detail: (unmet.reason as T2 | undefined)?.en ?? unmet.need };
  return { ok: true };
}

/** The undo of a part as another executor of the closed list, when there is one. */
/** The executor that undoes a part's executor, when there is one (a removal's `undo-<id>`, an upgrade's `retire-<id>`). */
export const inverseOf = (executor: string): string | undefined => INVERSE[executor];
const INVERSE: Record<string, string> = { "workflow.install": "workflow.remove", "agent.create": "agent.archive", "flow.add": "flow.remove", "mcp.add": "mcp.remove", "alta.connect": "alta.disconnect", "automation.enable": "automation.disable", "automation.disable": "automation.enable" };

/**
 * A step title for a part, from its own title or from what its executor does. An automation is named by the title the
 * chart declares for it (`automations[].title`, found by the part's own `args.key`; `c`: the chart), its key otherwise.
 */
export function partTitle(p: ChartPart, args: Record<string, unknown>, undo = false, c?: Pick<Chart, "automations"> & { id?: string; title?: unknown }, names: Readonly<Record<string, T2>> = {}): T2 {
  if (typeof args.host === "string" && (p.do === "agent.create" || p.do === "agent.archive")) {
    const who = names[args.host] ?? t(args.host, args.host);
    return (undo ? INVERSE[p.do] : p.do) === "agent.create" ? t(`Give it to the agent ${who.en}`, `Le donner à l'agent ${who.fr}`) : t(`Take it back from the agent ${who.en}`, `Le reprendre à l'agent ${who.fr}`);
  }
  if (p.title && !undo) return p.title as T2;
  const x = String(args.agent ?? args.flow ?? args.server ?? args.key ?? args.id ?? args.model ?? args.ref ?? args.pkg ?? "");
  const auto = (c?.automations ?? []).find(a => a?.key === (p.args as Record<string, unknown> | undefined)?.key)?.title as T2 | undefined;
  // An automation its own step made is taken away with its instance, not turned off (RFC 0047).
  if (undo && p.do === "automation.enable" && args.chart !== undefined) return t(`Remove: ${auto?.en ?? x}`, `Retirer : ${auto?.fr ?? auto?.en ?? x}`);
  if (auto && (p.do === "automation.enable" || p.do === "automation.disable")) {
    return (undo ? INVERSE[p.do] : p.do) === "automation.enable" ? t(`Turn on: ${auto.en}`, `Activer : ${auto.fr ?? auto.en}`) : t(`Turn off: ${auto.en}`, `Désactiver : ${auto.fr ?? auto.en}`);
  }
  // An agent that is the machine's main agent (RFC 0032): its work goes to the main agent, which stays.
  if (args.main === true && (p.do === "agent.create" || p.do === "agent.archive"))
    return (undo ? INVERSE[p.do] : p.do) === "agent.create" ? t(`Give the main agent the work of ${x}`, `Donner à l'agent principal le travail de ${x}`) : t(`Take the work of ${x} back from the main agent`, `Reprendre à l'agent principal le travail de ${x}`);
  // A module installed by its own chart is named by the chart's title ("Uninstall Briefs"), never its id.
  const own = (p.do === "workflow.install" && c?.id === args.id && c?.title && typeof c.title === "object") ? c.title as T2 : null;
  if (own) return (undo ? INVERSE[p.do] : p.do) === "workflow.install" ? t(`Install ${own.en}`, `Installer ${own.fr ?? own.en}`) : t(`Uninstall ${own.en}`, `Désinstaller ${own.fr ?? own.en}`);
  switch (undo ? INVERSE[p.do] : p.do) {
    case "agent.create": return t(`Create the agent ${x}`, `Créer l'agent ${x}`);
    case "agent.archive": return t(`Put the agent ${x} away`, `Ranger l'agent ${x}`);
    case "automation.enable": return t(`Turn on ${x}`, `Activer ${x}`);
    case "automation.disable": return t(`Turn off ${x}`, `Désactiver ${x}`);
    case "workflow.install": return t(`Install ${x}`, `Installer ${x}`);
    case "workflow.remove": return t(`Uninstall ${x}`, `Désinstaller ${x}`);
    case "skill.install": return t(`Add the skill ${x}`, `Ajouter la compétence ${x}`);
    case "skill.give": return t(`Give the skill ${x}`, `Donner la compétence ${x}`);
    case "project.kit": {
      const k = kitById(args.kit);
      return k ? t(k.does.en, k.does.fr) : t("Install the kit in the project", "Installer le kit dans le projet");
    }
    case "flow.add": return t(`Add the flow ${x}`, `Ajouter le flow ${x}`);
    case "flow.remove": return t(`Take the flow ${x} off this machine`, `Retirer le flow ${x} de cette machine`);
    case "mcp.add": return t(`Connect the MCP server ${x}`, `Brancher le serveur MCP ${x}`);
    case "mcp.remove": return t(`Take the MCP server ${x} away`, `Retirer le serveur MCP ${x}`);
    case "alta.connect": return t("Connect Alta's tools", "Brancher les outils d'Alta");
    case "alta.disconnect": return t("Take Alta's tools away", "Retirer les outils d'Alta");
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
    case "connector.connect":
      if (args.services === "search-console") return t("Allow Search Console on the Google account", "Autoriser la Search Console sur le compte Google");
      if (args.services === "search-console-analytics") return t("Allow Search Console and Analytics on the Google account", "Autoriser la Search Console et Analytics sur le compte Google");
      if (args.services === "send") return t("Connect the Google account that sends the mail", "Brancher le compte Google qui envoie les mails");
      return t(`Connect the ${name(args.id)} account`, `Brancher le compte ${name(args.id)}`);
    case "tablet.pair": return args.device === "ipad" ? t("Set up the iPad", "Préparer l'iPad") : t(`Pair the ${name(args.device)}`, `Appairer la ${name(args.device)}`);
    case "flow.secret": return t(`Give the password or key: ${String(args.label ?? id)}`, `Donner le mot de passe ou la clé : ${String(args.label ?? id)}`);
    case "channel.connect": return t(`Connect ${name(args.channel)}`, `Brancher ${name(args.channel)}`);
    case "channel.pair-approve": return t(`Link the phone to the ${name(args.channel)} bot`, `Relier le téléphone au bot ${name(args.channel)}`);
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
  // A part that runs for some answers only comes after its question.
  const w = p.when;
  if (w && "value" in w && !values.includes(w.value)) values.push(w.value);
  const named = String(p.args?.agent ?? p.args?.key ?? "");
  if (p.do === "agent.create") {
    walk((c.agents ?? []).find(a => a.id === named));
    walk((c.automations ?? []).filter(a => a.agent === named));
  }
  if (p.do === "automation.enable") walk((c.automations ?? []).find(a => a.key === named));
  // An MCP server's part comes with the values its arguments, variables and headers name (§10a).
  if (p.do === "mcp.add") walk(mcpOf(c)[String(p.args?.server ?? "")]);
  return { needs, values };
}

/** Inputs a sign-in's step asks at that moment: the executor's secret and one-time arguments the chart cannot write. */
/** The label of a secret a step asks: a channel's tokens by their name in the service, else "Paste it here". */
function secretLabel(exId: string, k: string, given: Record<string, unknown>): T2 {
  if (exId === "channel.connect" && given.channel === "slack") return k === "app_token" ? t("The app-level token (xapp-…)", "Le jeton d'app (xapp-…)") : t("The bot token (xoxb-…)", "Le jeton du bot (xoxb-…)");
  if (exId === "channel.connect" && (given.channel === "discord" || given.channel === "telegram")) return t("The bot token", "Le jeton du bot");
  if (exId === "flow.secret") return t("The password or key", "Le mot de passe ou la clé");
  return t("Paste it here", "À coller ici");
}

/** Where a channel's token is found in the service, shown under its field: Slack's two tokens, in the app's settings. */
function secretHint(exId: string, k: string, given: Record<string, unknown>): T2 | undefined {
  if (exId !== "channel.connect" || given.channel !== "slack") return undefined;
  return k === "app_token"
    ? t("Where: api.slack.com/apps, the app, Basic Information, App-Level Tokens, Generate Token and Scopes, with the scope connections:write. Socket Mode must be on. The App Credentials (Client ID, Signing Secret…) are not used.",
      "Où\u00a0: api.slack.com/apps, l'app, Basic Information, App-Level Tokens, Generate Token and Scopes, avec le droit connections:write. Socket Mode doit être activé. Les App Credentials (Client ID, Signing Secret…) ne servent pas.")
    : t("Where: api.slack.com/apps, the app, OAuth & Permissions (or Install App), Bot User OAuth Token, once the app is installed with Install to Workspace.",
      "Où\u00a0: api.slack.com/apps, l'app, OAuth & Permissions (ou Install App), Bot User OAuth Token, une fois l'app installée par Install to Workspace.");
}

/** Where a channel's bot token is made, opened from its field: the screen alone says where to go and what to bring back. */
const TOKEN_SOURCE: Record<string, NonNullable<Input["get"]>> = {
  telegram: { url: "https://t.me/BotFather", how: t(
    "In Telegram, BotFather makes the bot: send it /newbot, then a name, then a username ending in bot. Its answer holds the token, a line like 123456789:AA…",
    "Dans Telegram, BotFather crée le bot : lui envoyer /newbot, puis un nom, puis un identifiant qui finit par bot. Sa réponse contient le jeton, une ligne comme 123456789:AA…") },
  slack: { url: "https://api.slack.com/apps", how: t(
    "Slack gives two tokens, in the settings of the app that talks for the agents.",
    "Slack donne deux jetons, dans les réglages de l'app qui parle pour les agents.") },
  discord: { url: "https://discord.com/developers/applications", how: t(
    "In the Developer Portal: New Application, then Bot, with Message Content Intent on. Reset Token shows the token once.",
    "Dans le Developer Portal : New Application, puis Bot, avec Message Content Intent activé. Reset Token affiche le jeton une seule fois.") },
};
/** How the pairing code is got, under its field. */
const pairHint = (channel: unknown): T2 => { const n = (provider(String(channel))?.label as T2 | undefined)?.en ?? String(channel); return t(`Send any message to the bot in ${n}: it answers with this code.`, `Envoyer un message au bot dans ${n} : il répond avec ce code.`); };

/** The fields an executor asks the owner for, the arguments given left out: a generated step's, or its card's `asks`. */
export function askedInputs(exId: string, given: Record<string, unknown>): { inputs: Input[]; args: Record<string, unknown> } {
  const spec = EXECUTORS.find(e => e.id === exId)?.args ?? {};
  const inputs: Input[] = [], args: Record<string, unknown> = {};
  for (const [k, s] of Object.entries(spec) as [string, ParamSpec][]) {
    if (given[k] !== undefined) continue;
    if (exId === "signin.cli" && k === "token" && given.flow !== "secret") continue; // only the secret flow takes one
    // A channel: WhatsApp is linked by a QR code (no token), only Slack has an app-level token beside its bot token.
    if (exId === "channel.connect" && ((k === "token" && given.channel === "whatsapp") || (k === "app_token" && given.channel !== "slack"))) continue;
    const kind = paramKind(s);
    // connector.connect: the address is asked for a new connection; a service added to it (Search Console, sending) uses
    // the account already connected: its field shows only when the plan says none is (the card's `fill`).
    const addsService = exId === "connector.connect" && k === "email" && given.services !== undefined;
    const optional = (s as { required?: boolean }).required === false && !(exId === "connector.connect" && k === "email");
    if (kind === "secret") { const hint = secretHint(exId, k, given), get = exId === "channel.connect" && k === "token" ? TOKEN_SOURCE[String(given.channel)] : undefined; inputs.push({ id: k, kind: "secret", ...(optional ? { required: false } : {}), label: secretLabel(exId, k, given), ...(hint ? { hint } : {}), ...(get ? { get } : {}) } as Input); }
    else if (optional) continue;
    // The account's address (connector.connect): typed at the sign-in itself, so an account already connected asks
    // nothing. Never a value of the chart.
    // Its hint says why it is asked before the provider's page: the tool (gog) keeps the account under this address,
    // opens the page on it, and refuses any other account the page would return.
    else if (kind === "email" && !addsService) inputs.push({ id: k, kind: "email", label: t("The account's address", "L'adresse du compte"),
      hint: t("The sign-in page then opens on this account, and only this account is accepted: another one the page would return is refused.",
        "La page de connexion s'ouvre alors sur ce compte, et seul ce compte est accepté : un autre que la page renverrait est refusé.") } as Input);
    else if (kind === "email") inputs.push({ id: k, kind: "email", required: false, label: t("The account's address", "L'adresse du compte"),
      hint: t("The sign-in page then opens on this account, and only this account is accepted: another one the page would return is refused.",
        "La page de connexion s'ouvre alors sur ce compte, et seul ce compte est accepté : un autre que la page renverrait est refusé.") } as Input);
    else if (/^(code|token|key|password)$/.test(k)) {
      const o = s as { max?: number; pattern?: string };
      inputs.push({ id: k, kind: "text", ...(o.max ? { max: o.max } : {}), ...(o.pattern ? { pattern: o.pattern } : {}), label: t("The code received", "Le code reçu"), ...(exId === "channel.pair-approve" ? { hint: pairHint(given.channel) } : {}) } as Input);
    } else continue;
    args[k] = { input: k };
  }
  return { inputs, args };
}

/**
 * What the chart needs of the network, as the consent step says it (and `alta template`): one line for the level, then
 * one row per online service that applies to these values. Empty for a content chart.
 */
export function networkLines(c: Chart, chosen: Record<string, unknown>): { en: string[]; fr: string[] } {
  if (isContentChart(c)) return { en: [], fr: [] };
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
 * (the engine's marker of an earlier apply) still holds. So is a proof `automations` (RFC 0078): what an update waits for is
 * agreed to in the part's step, which is to do again until then. `raw`: the part's proofs as the chart writes them; `bound`:
 * resolves one with the release's bindings.
 */
function stepCheck(raw: Check[] | undefined, bound: (k: Check) => Check | undefined, extra: Check[] = []): Check | undefined {
  return allOf([...(raw ?? []).filter((k, i) => i === 0 || k?.type === "automations" || checkNeedRefs(k).length > 0).map(bound).filter((k): k is Check => !!k), ...extra]);
}

/**
 * The skills a part gives to an agent, as checks (alta-chart §9, RFC 0027): for a part `agent.create`, one `skill {
 * name, agent }` per skill its agent gets for the chosen values (`agentSkills`: a skill whose `when` does not hold is
 * not wanted), unless the part's proofs already check it. They join the check of the part's step: a part that creates
 * an agent is done only when the agent has every skill it gets.
 */
export function agentSkillChecks(chart: Pick<Chart, "agents" | "skills">, p: Pick<ChartPart, "do" | "args" | "proof">, chosen: Record<string, unknown> = {}): Check[] {
  if (p.do !== "agent.create") return [];
  const agent = (p.args as { agent?: unknown } | undefined)?.agent;
  const flat = (p.proof ?? []).flatMap(k => (k?.type === "all" ? ((k as { of?: Check[] }).of ?? []) : [k])) as { type?: unknown; name?: unknown; agent?: unknown }[];
  return agentSkills(chart, agent, chosen)
    .filter(slug => !flat.some(k => k?.type === "skill" && k.name === slug && k.agent === agent))
    .map(slug => ({ type: "skill", name: slug, agent }) as unknown as Check);
}

/** What the plan is computed for: the release, the machine, the owner's choices. */
export interface PlanOptions {
  /** The agents of the chart that are the machine's main agent in its space (RFC 0032, `space.main`): their
   *  agent.create and agent.archive run with `main: true`, and their proofs read `main`. */
  onMain?: string[];
  /** The owner's values (the release's); defaults fill the rest. */
  values?: Record<string, unknown>;
  /** The chart is being added: its questions are asked, the owner has not agreed yet (alta-chart §14, "Before the
   *  agreement"). The proofs of its consent, its answers and the charts it requires take the answers kept so far. */
  adding?: boolean;
  /** The questions are still to be answered: a value asked for one answer only (`values.<id>.when`) keeps its step, for a
   *  page that asks them in a row; else it has one once that answer is given. */
  asking?: boolean;
  /** The charts installed on this machine, id → version. */
  installed?: Installed;
  /** The release went back to this version of the chart (`alta rollback`) from the version `from`: the plan has its
   *  `rollback` section. */
  rollback?: { from: string };
  /** The bindings of its needs (the release's, or computed by the caller); absent: `bind(chart, setup, host)`. */
  bindings?: Record<string, Binding>;
  /** The owner's defaults and connected providers, when `bindings` is absent. */
  setup?: Setup;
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
   * interface that draws a Change button on the done step (<alta-journey>; docs/ui/COMPONENTS.md).
   */
  change?: "words" | "control";
  /** What the consent of the agents' threads knows of the space it installs in (RFC 0023 §9): its peers now, the runtime without MCP. */
  threads?: ThreadsConsentOptions;
  /**
   * The objects this chart declares that another installed chart declares too, `<kind>:<id>` → that chart's id
   * (core/charts/owners.ts `sharedWith`): the removal leaves them in place, never undoing what another chart owns.
   */
  keep?: Readonly<Record<string, string>>;
  /** The folder of the archive where the removal of this instance copies its agents' workspaces, as shown to the owner
   *  (relative to the home, `~/.local/share/archive/<date>/alta-charts/<id>`): the removal's summary names it. */
  archive?: string;
  /** The space the chart is installed in (RFC 0020): the consent names it in what the chart reads of its knowledge; a
   *  space other than `default` goes in the `space` argument of the steps of its parts (their runtime names, §5). */
  space?: string;
  /** The project of a project instance (RFC 0029 §3): its checks read that instance (`space` and `project`), its part
   *  `project.kit` acts in that project's folder, and a generated step `project` proves the folder first. */
  project?: string;
  /** The parts of the revision this one replaces (an upgrade, a rollback) that this chart no longer has, generated
   *  parts included (an MCP server's `mcp-<id>`), with that revision's arguments: each one whose executor has an inverse
   *  becomes a step `retire-<id>` that takes away what it made (alta-chart §15, "An upgrade takes away a removed part"). */
  retired?: ChartPart[];
  /** The parts of earlier revisions whose step `retire-<id>` has not ended well: what they made is still there, so the
   *  removal takes it away too (a step `undo-<id>`). */
  left?: ChartPart[];
  /** The servers this chart declares with `share: "space"` that an instance of its space installed before it registered
   *  already (RFC 0020 §9, core/charts/owners.ts `sharedHeld`): each one's step proves it is there, with no secret asked. */
  sharedHeld?: readonly string[];
  /** The shared servers of its space this chart uses that no other instance declares or uses any more (RFC 0020 §9,
   *  core/charts/owners.ts `usedLast`): its removal takes each away (a step `undo-uses-<server>`, `mcp.remove`). */
  usedLast?: readonly string[];
  /** The names for people of the machine's agents, by their name in the runtime: a step that gives one a plugin says it. */
  agentNames?: Readonly<Record<string, T2>>;
  /** The channel group of its space each channel need goes to (RFC 0020 §8, the release's `talk`): the provider's
   *  connection steps run for that group (`space`, `talk`), each proven by `channel { id, group }`. */
  talk?: Readonly<Record<string, string>>;
  /** The space blocks some chart of that space declares: a read of another block gets a line that says no chart fills it. */
  filledBlocks?: readonly string[];
  /** A bundle's members as the caller found them (RFC 0037): each chart of the catalog with its own consent, computed
   *  for this space; a member the caller could not find is absent (its step still proves it, by its id). */
  members?: readonly PlanMember[];
  /** A bundle's optional members the owner unticked at the consent: not installed (RFC 0037 §3.2). */
  without?: readonly string[];
}

/** A member of a bundle, as the caller resolved it: its chart and the consent of its own install here. */
export interface PlanMember { chart: Chart; consent: PlanConsent }

/** The title of a need step, by kind. */
export const NEED_TITLE: Readonly<Record<NeedKind, T2>> = {
  mind: t("The mind it thinks with", "L'esprit avec lequel il pense"),
  channel: t("How it sends its messages", "Comment il envoie ses messages"),
  browser: t("The browser it uses", "Le navigateur qu'il utilise"),
  embeddings: t("How it indexes its memory", "Comment il indexe sa mémoire"),
  rerank: t("Who ranks what its memory finds", "Qui classe ce que sa mémoire trouve"),
  database: t("Where it keeps its data", "Où il garde ses données"),
  speech: t("The voice it reads aloud with", "La voix avec laquelle il lit à voix haute"),
  transcription: t("How it turns voice notes into text", "Comment il transforme les messages vocaux en texte"),
};
/**
 * The title of a need's step: its kind's (NEED_TITLE), numbered from the second need of that kind on, in the order the
 * needs are listed ("The mind it thinks with (2)"): two steps of one plan never read the same.
 */
export function needTitle(needs: Readonly<Record<string, { kind?: unknown }>>, id: string): T2 {
  const kind = needs[id]?.kind as NeedKind;
  const base = NEED_TITLE[kind];
  if (!base) return t(id, id);
  const rank = Object.entries(needs).filter(([, n]) => n?.kind === kind).findIndex(([k]) => k === id);
  return rank > 0 ? t(`${base.en} (${rank + 1})`, `${base.fr} (${rank + 1})`) : base;
}

/** One provider in a need step's words: "Thinks with the Claude subscription". */
function providerLine(p: Provider, facts?: FoundFacts): T2 {
  const ph = p.phrase as T2;
  // Already on the machine: which one it is, so the owner knows what they would share.
  const seen = p.kind === "database" ? factsWords("PostgreSQL", facts) : undefined;
  const base = seen ? seen : p.kind === "mind" ? t(`Thinks with ${ph.en}`, `Pense avec ${ph.fr}`)
    : p.kind === "channel" ? t(`Sends its messages ${ph.en}`, `Envoie ses messages ${ph.fr}`)
    : p.kind === "embeddings" ? t(`Indexes its memory ${ph.en}`, `Indexe sa mémoire ${ph.fr}`)
    : p.kind === "rerank" ? t(`Its search results are ranked ${ph.en}`, `Ses résultats de recherche sont classés ${ph.fr}`)
    : p.kind === "database" ? t(`Keeps its data ${ph.en}`, `Garde ses données ${ph.fr}`)
    : p.kind === "speech" ? t(`Reads aloud ${ph.en}`, `Lit à voix haute ${ph.fr}`)
    : p.kind === "transcription" ? t(`Transcribes voice notes ${ph.en}`, `Transcrit les messages vocaux ${ph.fr}`) : t(`Uses ${ph.en}`, `Utilise ${ph.fr}`);
  const c = p.consent as T2 | undefined;
  return c ? t(`${base.en}. ${c.en}`, `${base.fr}. ${c.fr}`) : base;
}

/**
 * Is a binding answered with no question (rules 0, 3, 4, 4b of `bind`)? Rules 5 and 6 ask, preselected; so does an
 * optional need left out because none of its providers is connected (rule 2): unticked, the owner may tick it.
 */
export const answeredBinding = (b: Binding): boolean =>
  b.status === "skip" ? b.rule === 0 : (b.status === "bound" || b.status === "connect") && (b.rule === 0 || b.rule === 3 || b.rule === 4 || b.rule === "4b");

/** The choice of an optional need that leaves it unticked: no provider. */
const notUsed = { id: NO_PROVIDER, label: t("Not used", "Non utilisé"), hint: t("The chart works without it.", "Le chart fonctionne sans.") };

/**
 * The need step `need-<id>` (RFC 0003 §2): a choice whose ids are provider ids, words and resources from the provider
 * table. Answered with no question, it shows the binding and "change" when there is another candidate; asked, the
 * preselected provider comes first and is the recommended one. Proven by `chart { id, need }`.
 */
export function needStep(chartId: string, b: Binding, words = true, all: Readonly<Record<string, { kind?: unknown }>> = { [b.need]: b }): Step | undefined {
  if (b.status === "unmet" || !b.candidates.length) return undefined;
  const answered = answeredBinding(b);
  const off = b.status === "skip";
  // The provider it goes with first, answered or proposed (`recommended`): a page reads the answer as the first choice
  // of a step that recommends none (ui-core `releaseAnswerOf`). Its "change" stays after Ready: the answer then goes
  // through a new revision (changePlan), never rewritten in place.
  // Those this machine is too small for come last: their `resources` grey them, with what is missing.
  // So do the minds the machine's agent does not think with.
  const ids = [...(b.provider ? [b.provider, ...b.candidates.filter(x => x !== b.provider)] : b.candidates), ...(b.tooBig ?? []), ...(b.notCarried ?? [])];
  const providers = ids.map(id => {
    const p = provider(id)!;
    return { id, label: p.label, hint: providerLine(p, b.facts?.[id]), icon: id, ...(p.resources ? { resources: p.resources } : {}), ...(b.notCarried?.includes(id) ? { off: { why: t("Not with this agent.", "Pas avec cet agent.") } } : {}), ...(!answered && id === b.provider ? { recommended: true } : {}) };
  });
  // An optional need can be left unticked: "Not used" first while it is (recommended when asked), last once ticked.
  const choices = !b.optional ? providers : off ? [{ ...notUsed, ...(answered ? {} : { recommended: true }) }, ...providers] : [...providers, notUsed];
  // The chart's own sentence; with none, an optional need is not said to be needed.
  const own = (all[b.need] as { why?: T2 } | undefined)?.why;
  const why = own && own !== NEED_WHY[b.kind] ? own : b.optional ? t("Optional: the chart works without it.", "Facultatif : le chart fonctionne sans.") : NEED_WHY[b.kind];
  const chosen = provider(b.provider);
  const more = words && (b.candidates.length > 1 || b.optional);
  const hint = off && answered
    ? t(`${notUsed.label.en}${words ? " · change" : ""}`, `${notUsed.label.fr}${words ? " · changer" : ""}`)
    : answered && chosen
    ? t(`${providerLine(chosen, b.facts?.[chosen.id]).en}${more ? " · change" : ""}`, `${providerLine(chosen, b.facts?.[chosen.id]).fr}${more ? " · changer" : ""}`)
    : why;
  return { id: `need-${b.need}`, kind: "choice", title: needTitle(all, b.need), hint, choices, check: { type: "chart", id: chartId, need: b.need } } as Step;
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
export function valueStep(chartId: string, id: string, v: Value, given?: unknown, words = true, idea?: unknown): Step {
  const saves = `values.${id}`;
  const check = { type: "chart", id: chartId, value: id } as Check;
  const answered = given !== undefined && given !== "";
  const hint = answered ? (() => { const w = valueWords(v, given); return words ? t(`${w.en} · change`, `${w.fr} · changer`) : w; })() : v.hint as T2 | undefined;
  const base = { id: `value-${id}`, title: v.label, ...(hint ? { hint } : {}), saves, check };
  if (v.kind === "choice" || v.kind === "boolean") {
    const all: NonNullable<Step["choices"]> = v.kind === "choice" ? v.choices ?? [] : [{ id: "true", label: t("Yes", "Oui") }, { id: "false", label: t("No", "Non") }];
    // The answer it has (its default when none was given) first, as a need's provider; answered, none is recommended.
    const now = String(answered ? given : v.default ?? ""), mine = all.find(c => c.id === now);
    const choices = (mine ? [mine, ...all.filter(c => c !== mine)] : all).map(({ recommended, ...c }) => (recommended && !answered ? { ...c, recommended } : c));
    return { ...base, kind: "choice", choices } as Step;
  }
  const input = { ...valueInput(id, v), saves, ...(answered ? { default: given } : v.default !== undefined ? { default: v.default } : idea !== undefined ? { default: idea } : {}) } as unknown as Input;
  return { ...base, kind: "action", inputs: [input] } as Step;
}

/**
 * What a generated install step comes with (RFC 0003 §4), carried by the step as `selector`: `consent` (the consent
 * and the `requires-<chart>` steps), `part:<id>`, `need:<id>` (its step, its provider's sign-ins and sites, its bind
 * into the runtime), `value:<id>` (its step, and `part-main` when the main agent's name references it), `signin:<id>`
 * (a sign-in of the chart's own `signins`), `ready` (every `ready-<n>`). What an app groups the steps by, and what
 * an app's own files name to render a part of the plan.
 */
export type PlanSelector = "consent" | "ready" | `member:${string}` | `part:${string}` | `need:${string}` | `value:${string}` | `signin:${string}`;

/** One section of a plan, shown as one unit (an app's own section; a dashboard: a task list): its words and its steps. */
export interface PlanSection { title: Text; summary?: Text; steps: Step[] }

/**
 * The install plan of a chart (alta-chart §15): its identity, then what each operation does, as ordered steps.
 * `install`: every step carries its `selector` (PlanSelector). `remove`: each part's undo, newest first (empty when no
 * part has one). `rollback`: only with `rollback` in the options, its consent then the install steps again.
 */
export interface InstallPlan {
  chart: string;
  version: string;
  title: Text;
  summary?: Text;
  install: PlanSection;
  remove: PlanSection;
  rollback?: PlanSection & { from: string };
}

/**
 * The consent step of a chart's install (alta-chart §15), as data: its words, and what they are made of, so that any
 * renderer can show it its own way (`alta template` prints it). `text` is the step's hint, word for word: what the
 * chart asks for, each need and the provider bound to it, the risk level and its reasons, what it uses online, and
 * what repairs itself.
 */
export interface PlanConsent {
  title: T2;
  text: T2;
  /** What the chart asks for on this machine: its agents, sign-ins and services, counted. */
  asks: { en: string[]; fr: string[] };
  /** The risk level and its reasons, computed on the parts this install applies (core/charts/risk.ts). */
  risk: Risk;
  /** Each need, the provider it goes with (or why none fits), and its line of the step. */
  needs: { need: string; kind: string; status: string; provider?: string; candidates: string[]; optional: boolean }[];
  needLines: { en: string[]; fr: string[] };
  /** What the chart reaches online, with the choices made (core/charts/plan.ts networkLines). */
  online: { en: string[]; fr: string[] };
  /** What repairs itself and is reported, and what is always asked (RFC 0004 §5c). */
  repairs: { en: string[]; fr: string[] };
  /** The MCP servers it connects to the agents (§10a): what runs, from where, and the secrets each asks. */
  mcp: { en: string[]; fr: string[] };
  /** What its agents read, propose and write of the knowledge of the space (alta-knowledge-0.1 §3); empty when it declares none. */
  knowledge: { en: string[]; fr: string[] };
  /** Per agent that declares threads: whom it may ask, who may ask it, the work it takes (RFC 0023 §9). */
  threads: { en: string[]; fr: string[] };
  /** The conversation opened once it is installed (RFC 0056); empty when the chart declares none. */
  personalize: { en: string[]; fr: string[] };
}

/** The consent lines of a chart's knowledge (alta-knowledge-0.1 §3), in the space it is installed in. */
function knowledgeConsent(c: Chart, o: PlanOptions): { en: string[]; fr: string[] } {
  if (!c.knowledge) return { en: [], fr: [] };
  return knowledgeLines(c as { id: string; knowledge?: Knowledge }, o.space, o.filledBlocks ? new Set(o.filledBlocks) : undefined);
}

/** The consent of a chart (the expanded chart `c`, its bindings and chosen values, as installSteps reads them). */
/** A count with its word, in the singular or the plural: "1 service", "3 services". */
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function consentOf(chart: Chart, c: Chart, bindings: Record<string, Binding>, chosen: Record<string, unknown>, o: PlanOptions) {
  const title = c.title as T2;
  const asks: string[] = [];
  if (c.agents?.length) asks.push(`${count(c.agents.length, "agent", "agents")}: ${c.agents.map(a => (a.name as T2).en).join(", ")}`);
  // A sign-in whose executor does not run on this host's system is left out there, as a part is (alta-chart §5).
  const runsHere = (use: string) => !o.host || (EXECUTORS.find(e => e.id === use)?.os ?? []).includes(o.host.os);
  // An optional sign-in is counted apart: it is offered, never asked.
  // The same secret for two missions of the chart (one sign-in each, with its own `when`) is asked once.
  // The one asked is the first that is required, else the first: a mission that cannot do without it says so.
  const held = Object.entries(c.signins ?? {}).filter(([, s]) => holds(s.when, chosen) && runsHere(s.use))
    .filter(([id, s], _i, all) => {
      const key = (x: typeof s) => (x.use === "flow.secret" ? `${x.use}/${String(x.args?.name)}` : JSON.stringify([x.use, x.args, x.proof]));
      const same = all.filter(([, x]) => key(x) === key(s));
      return (same.find(([, x]) => x.optional !== true) ?? same[0])[0] === id;
    });
  const signins = held.filter(([, s]) => s.optional !== true), optSignins = held.length - signins.length;
  const sites = Object.values(bindings).flatMap(siteSignins);
  if (signins.length + sites.length) asks.push(count(signins.length + sites.length, "sign-in", "sign-ins"));
  if (optSignins) asks.push(count(optSignins, "optional sign-in", "optional sign-ins"));
  if (c.services?.length) asks.push(count(c.services.length, "service", "services"));
  const servers = Object.values(mcpOf(c)).filter(s => holds(s.when, chosen)).length;
  if (servers) asks.push(count(servers, "MCP server", "MCP servers"));
  const fr: string[] = [];
  if (c.agents?.length) fr.push(`${count(c.agents.length, "agent", "agents")} : ${c.agents.map(a => (a.name as T2).fr).join(", ")}`);
  if (signins.length + sites.length) fr.push(count(signins.length + sites.length, "connexion", "connexions"));
  if (optSignins) fr.push(count(optSignins, "connexion facultative", "connexions facultatives"));
  if (c.services?.length) fr.push(count(c.services.length, "service", "services"));
  if (servers) fr.push(count(servers, "serveur MCP", "serveurs MCP"));
  const net = networkLines(c, chosen);
  // What each MCP server runs, from where, and the secrets it asks (§10a): agreed to here, typed at its own step.
  const mcp = mcpLines(c, chosen);
  const mcpEn = mcp.en.length ? `\n\n${mcp.en.join("\n")}` : "", mcpFr = mcp.fr.length ? `\n\n${mcp.fr.join("\n")}` : "";
  const threads = consentThreads(c, o);
  // The parts this install applies here (the same list the part steps come from): the risk names only those
  // (a part another host runs, such as `base` on a hosted server, is never listed).
  const applied = partOrder({ ...chart, parts: withMainPart(chart) }, chosen, o.host);
  const appliedIds = new Set(applied.map(p => p.id));
  // A provider already connected on the machine (bound, not to connect) asks no sign-in of this install.
  const connected = Object.values(bindings).filter(b => b.status === "bound" && b.provider).map(b => b.provider as string);
  const r = riskOf({ ...chart, parts: (chart.parts ?? []).filter(p => appliedIds.has(p.id)) }, {}, bindingIds(bindings), connected);
  const risk = riskLines(r);
  // Reuse is never invisible: one line per need says which provider it goes with, and "change" when there is a choice.
  const words = o.change !== "control";
  const bound = bindingLines(bindings, words);
  const needEn = bound.en.length ? `\n\n${bound.en.join("\n")}` : "", needFr = bound.fr.length ? `\n\n${bound.fr.join("\n")}` : "";
  // What the chart repairs by itself and reports, and what is always asked (RFC 0004 section 5c).
  const fix = repairLines(repairPlan(c, o.repairPolicy ?? "auto", chosen));
  const fixEn = fix.en.length ? `\n\n${fix.en.join("\n")}` : "", fixFr = fix.fr.length ? `\n\n${fix.fr.join("\n")}` : "";
  const know = knowledgeConsent(c, o);
  const talk = personalizeLines(c), talkEn = talk.en.length ? `\n\n${talk.en.join("\n")}` : "", talkFr = talk.fr.length ? `\n\n${talk.fr.join("\n")}` : "";
  const knowEn = know.en.length ? `\n\n${know.en.join("\n")}` : "", knowFr = know.fr.length ? `\n\n${know.fr.join("\n")}` : "";
  const netEn = `${needEn}\n\n${risk.en.join("\n")}${mcpEn}${knowEn}${threads.textEn}${talkEn}${net.en.length ? `\n\n${net.en.join("\n")}` : ""}${fixEn}`, netFr = `${needFr}\n\n${risk.fr.join("\n")}${mcpFr}${knowFr}${threads.textFr}${talkFr}${net.fr.length ? `\n\n${net.fr.join("\n")}` : ""}${fixFr}`;
  const consent: PlanConsent = {
    title: t("What this asks for", "Ce que ça demande") as T2,
    text: t(`Asked by ${title.en}: ${asks.join("; ") || "nothing on this machine"}. Each change shows its own card before it runs.${netEn}`,
      `Demandé par « ${title.fr} » : ${fr.join(" ; ") || "rien sur cette machine"}. Chaque changement montre sa propre carte avant de tourner.${netFr}`) as T2,
    asks: { en: asks, fr },
    risk: r,
    needs: Object.values(bindings).map(b => ({ need: b.need, kind: b.kind, status: b.status, ...(b.provider ? { provider: b.provider } : {}), candidates: b.candidates, optional: b.optional })),
    needLines: bound,
    online: net,
    mcp,
    knowledge: know,
    threads: threads.lines,
    personalize: talk,
    repairs: fix,
  };
  return { ...consent, signins: held };
}

/** The threads of the consent (RFC 0023 §9): the lines, and the paragraph they add to the step's words. */
function consentThreads(c: Chart, o: PlanOptions) {
  const lines = threadsConsentLines(c as never, o.threads);
  return { lines, textEn: lines.en.length ? `\n\n${lines.en.join("\n")}` : "", textFr: lines.fr.length ? `\n\n${lines.fr.join("\n")}` : "" };
}

/** The consent of a chart's install, as data (PlanConsent): the same options as installPlan. */
export function planConsent(chart: Chart, o: PlanOptions = {}): PlanConsent {
  if (isBundle(chart)) return bundleConsent(chart, o);
  chart = withAsked(chart);
  const bindings = o.bindings ?? bind(chart, o.setup ?? {}, o.host);
  const c = expandChart(chart, bindings, { carries: o.carries, runtime: o.runtime });
  const given = { ...prefilled(chart.values as never, o.sources, o.values), ...(o.values ?? {}) };
  const chosen = withBindings(withDefaults(c.values as never, given), bindings);
  const { signins: _s, ...consent } = consentOf(chart, c, bindings, chosen, o);
  return consent;
}

/** The install steps of a chart in the order of RFC 0003 §3 (each with its selector), and what the rest of the plan reads. */
/** An automation's step names it by its key, the runtime's own name: `<space>--<key>` in a space other than default (RFC 0020 §5). */

/** An agent of the instance that is the machine's main agent (RFC 0032): its create and archive say `main: true`. */
function mainArg(onMain: readonly string[] | undefined, d: string, args: Record<string, unknown>, chosen: Record<string, unknown>) {
  if (!((d === "agent.create" || d === "agent.archive") && typeof args.agent === "string" && onMain?.includes(args.agent))) return;
  // A plugin installed alone goes to the agent its owner chose (alta-plugin-0.1 §8): `host`, its name in the runtime.
  const host = hostOf(args.agent, chosen);
  delete args.host;
  if (host === "main") args.main = true; else args.host = host;
}

/** Whether the chart gives this automation to the machine's main agent: no part creates that agent, so the step makes it. */
const automationOnMain = (c: Pick<Chart, "automations">, key: unknown): boolean => (c.automations ?? []).some(a => a?.key === key && a?.agent === "main");

/** In a project instance: `<space>--<project>--<key>`, with the instance the step acts for (RFC 0047). */
function spacedKey(o: Pick<PlanOptions, "space" | "project">, c: Pick<Chart, "id" | "automations">, d: string, args: Record<string, unknown>) {
  const chart = c.id;
  // The instance is the plan's to say, never the chart's own arguments.
  if (d === "automation.enable" || d === "automation.disable") { delete args.chart; delete args.space; delete args.project; }
  const { space, project } = o;
  if (project && (d === "automation.enable" || d === "automation.disable") && typeof args.key === "string") {
    Object.assign(args, { key: projectKey(space, project, args.key), chart, space: space ?? "default", project });
    return;
  }
  if ((d === "automation.enable" || d === "automation.disable") && automationOnMain(c, args.key)) Object.assign(args, { chart, ...(space && space !== "default" ? { space } : {}) });
  if (space && space !== "default" && (d === "automation.enable" || d === "automation.disable" || d === "automation.run") && typeof args.key === "string") args.key = runtimeName(space, args.key);
}

/**
 * The step that gives an agent its place on a channel, and where to write to it, in words. The place has one name on the
 * channel, the agent's in the owner's language (channel.topics): the hint gives that one, whatever language it is read in.
 */
function placeWords(a: { id: string; name?: unknown }, on: string, language?: unknown): { title: T2; hint: T2 } {
  const name = a.name as string | { en?: string; fr?: string } | undefined;
  const en = (typeof name === "string" ? name : name?.en) || a.id, fr = (typeof name === "string" ? name : name?.fr) || en;
  const there = typeof language === "string" ? (/^fr/i.test(language) ? fr : en) : undefined;
  const label = (provider(on)?.label ?? t(on, on)) as T2;
  const [ten, tfr, where, ou] = on === "telegram" ? ["its own topic in the Telegram group", "son sujet dans le groupe Telegram", "in Telegram, in the group with the bot, topic", "dans Telegram, dans le groupe avec le bot, sujet"]
    : on === "whatsapp" ? ["its own WhatsApp group", "son groupe WhatsApp", "in WhatsApp, in the community “Alta”, group", "dans WhatsApp, dans la communauté « Alta », groupe"]
      : [`its own ${label.en} channel`, `son canal ${label.fr}`, `in ${label.en}, in the channel of`, `dans ${label.fr}, dans le canal de`];
  return { title: t(`Give ${en} ${ten}`, `Donner à ${fr} ${tfr}`), hint: t(`To talk with ${en}: ${where} “${there ?? en}”.`, `Pour parler à ${fr} : ${ou} « ${there ?? fr} ».`) };
}

function installSteps(chart: Chart, o: PlanOptions) {
  if (isBundle(chart)) return bundleSteps(chart, o);
  chart = withAsked(chart);
  const bindings = o.bindings ?? bind(chart, o.setup ?? {}, o.host);
  const c = expandChart(chart, bindings, { carries: o.carries, runtime: o.runtime });
  // What `from` fills is answered at the consent; the release's own values come over it.
  const given = { ...prefilled(chart.values as never, o.sources, o.values), ...(o.values ?? {}) };
  const chosen = withBindings(withDefaults(c.values as never, given), bindings);
  const installed = o.installed ?? {};
  const title = c.title as T2;
  const steps: Step[] = [];
  // The selector the steps pushed now come with (a need's sign-ins and bind come with the need).
  let owner: PlanSelector = "consent";

  // 1. What this asks for: one step the owner agrees to.
  const consent = consentOf(chart, c, bindings, chosen, o);
  const signins = consent.signins;
  const words = o.change !== "control";
  // The parts this install applies here, in order (the risk of the consent names only those).
  const applied = partOrder({ ...chart, parts: withMainPart(chart) }, chosen, o.host);
  const placed = new Set<string>();
  // Each step says, as served, the selector it comes with (`selector`): what a `from` and a guide's `only` name.
  const push = (st: Step) => { if (placed.has(st.id)) return; placed.add(st.id); steps.push({ ...st, selector: owner } as Step); };
  push({
    id: "consent", kind: "choice",
    title: consent.title,
    hint: consent.text,
    choices: [{ id: "agree", label: t("I agree", "Je suis d'accord") }],
    // The release is written at the consent (RFC 0003 §7): its record is the proof the owner agreed.
    check: { type: "chart", id: c.id },
  } as Step);
  // A project instance (RFC 0029 §4): its folder still exists and is a git work tree, proven first.
  if (o.project) push({ id: "project", kind: "check", title: t("The project's folder is there, under git", "Le dossier du projet est là, sous git"), check: { type: "project" } } as Step);

  // 2. Charts required first; one an answer asks for (`when`), right after that answer (below).
  const requireChart = (r: RequiredChart) => {
    if (r.optional || (installed[r.id] && satisfies(installed[r.id], r.version ?? ">=0.0.0"))) return;
    push({ id: `requires-${r.id}`, kind: "check", title: t(`Install ${r.id} first`, `Installer ${r.id} d'abord`), check: { type: "chart", id: r.id, ...(r.version ? { version: r.version } : {}) } } as Step);
  };
  for (const r of c.requires?.charts ?? []) if (!r.when) requireChart(r);

  // 3. The parts in install order; right before each, the steps it waits for that are not placed yet (RFC 0003 §3):
  // its needs (the need step, the provider's sign-ins and sites, the bind into the runtime), its own sign-ins, the
  // values its arguments name. Then what is left, in the chart's order; then the ready proofs.
  const expanded = new Map((c.parts ?? []).map(p => [p.id, p]));
  const platforms = (c.support?.platforms ?? []).map(x => x.os);
  const partStep = (p: ChartPart) => {
    // A server of the space another instance registered (RFC 0020 §9): registered once, its secrets asked once.
    const server = p.do === "mcp.add" ? String(p.args?.server ?? "") : "";
    if (server && o.sharedHeld?.includes(server) && checkOf(p))
      return { id: `part-${p.id}`, kind: "check", title: t(`Use the space's MCP server ${server}`, `Utiliser le serveur MCP ${server} de l'espace`), check: checkOf(p) } as Step;
    const args = resolveRefs(p.args as Record<string, unknown>, chosen);
    if (p.do === "agent.create" || p.do === "agent.archive" || p.do === "skill.install" || p.do === "flow.add" || p.do === "mcp.add" || p.do === "alta.connect") args.chart = c.id;
    // An instance of a space other than default: its executors name its runtime objects `<space>--<id>` (RFC 0020 §5).
    if (args.chart && o.space && o.space !== "default") args.space = o.space;
    // A project's kit (RFC 0029 §4): the instance it acts for, and the providers of the minds it names.
    if (p.do === "project.kit") {
      Object.assign(args, { chart: c.id, space: o.space ?? "default", ...(o.project ? { project: o.project } : {}) });
      const named = Array.isArray(p.args?.minds) ? (p.args!.minds as unknown[]) : [];
      const providers = [...new Set(named.map(m => resolveRefs({ m }, chosen).m).filter((w): w is string => typeof w === "string" && w !== "" && w !== "none"))];
      if (providers.length) args.minds = providers.join(","); else delete args.minds;
    }
    mainArg(o.onMain, p.do, args, chosen);
    // An automation's step names it by its key, which is the runtime's own name there: `<space>--<key>`.
    spacedKey(o, c, p.do, args);
    // The secrets an MCP server asks are typed at its step (§10a): one input each, feeding secret1 … secret4.
    const secrets = p.do === "mcp.add" ? mcpSecrets(mcpOf(c)[String(p.args?.server ?? "")] as McpServer) : [];
    for (const x of secrets) args[x.arg] = { input: x.arg };
    const inputs = secrets.map(x => ({ id: x.arg, kind: "secret", required: false, label: x.label,
      hint: x.hint ?? t("Sent to this machine only, then to the runtime's secret store; never shown again. Left empty when it was given before: the one kept stays.",
        "Envoyé à cette machine seulement, puis au coffre à secrets du runtime ; jamais réaffiché. Laissé vide quand il a déjà été donné : celui gardé reste.") } as Input));
    // With no host known, a part that exists only on some hosts or systems says so on its step.
    const exOs = EXECUTORS.find(e => e.id === p.do)?.os ?? [];
    const narrower = !o.host && platforms.length > 0 && platforms.some(x => !exOs.includes(x));
    return { id: `part-${p.id}`, kind: "action", title: partTitle(p, args, false, c, o.agentNames), ...(p.host && !o.host ? { host: p.host } : {}), ...(narrower ? { os: platforms.filter(x => exOs.includes(x)) } : {}),
      ...(inputs.length ? { inputs } : {}),
      run: { do: p.do, args }, ...(checkOf(p) ? { check: checkOf(p) } : {}) } as Step;
  };
  // A part of the chart: its first proof, those that name a need and what an update waits for; a generated part (bind, main): its proof.
  const ownParts = new Map(withMainPart(chart).map(x => [x.id, x]));
  // In a space other than default, a proof names the runtime names of the instance's objects (RFC 0020 §5); in a
  // project instance, each check that reads the instance names its space and project (RFC 0029 §3).
  const inSpace = (k: Check | undefined): Check | undefined => (k ? projectCheck(o.space, o.project, runtimeCheck(o.project ? undefined : o.space, onMainCheck(o.onMain, k, chosen))) : k);
  const checkOf = (p: ChartPart): Check | undefined => inSpace(stepCheck(ownParts.get(p.id)?.proof ?? p.proof, k => boundProof(chart, bindings, k), agentSkillChecks(chart, p, chosen)));
  const ownSignins = new Map(signins);
  const chartSignins = new Set(Object.keys(chart.signins ?? {}));
  // `again`: the sign-in of a provider already connected for the machine. Its step is in the plan, done while its proof
  // holds, so that a todo naming it (its alive proof failing: alta.system/1 §6) is a step to do again, like any other.
  const placeSignin = (id: string, group?: string, again = false) => {
    // A channel group connects even when its provider is connected for the machine: the provider's row gives its steps.
    const s = ownSignins.get(id) ?? (group || again ? Object.values(bindings).flatMap(b => provider(b.provider)?.signins ?? []).find(ps => ps.id === id) as (typeof signins)[number][1] | undefined : undefined);
    if (!s || placed.has(`signin-${id}`)) return;
    for (const r of s.requires ?? []) if (r.startsWith("signin:")) placeSignin(r.slice(7), group, again);
    const args = resolveRefs(s.args as Record<string, unknown>, chosen);
    // A channel group of the space (RFC 0020 §8): its connection names the group.
    // A group's people are allowed by the group step (the person paired on the bot), never by a DM pairing code: no pairing.
    if (group && s.use === "channel.pair-approve") return;
    const grouped = group && (s.use === "channel.connect" || s.use === "channel.pair-approve");
    if (grouped) { args.space = o.space ?? "default"; args.talk = group; }
    // The secret of a flow is kept for the flows of its space.
    if (s.use === "flow.secret" && o.space && o.space !== "default") args.space = o.space;
    const asked = askedInputs(s.use, args);
    const before = owner;
    // A sign-in of the chart's own comes with itself; a provider's, with the need it is bound for.
    if (chartSignins.has(id)) owner = `signin:${id}`;
    else if (!owner.startsWith("need:")) {
      const n = Object.values(bindings).find(b => (provider(b.provider)?.signins ?? []).some(ps => ps.id === id))?.need;
      owner = n !== undefined ? `need:${n}` : `signin:${id}`;
    }
    // With no host known, a sign-in that exists only on some of the chart's systems says so on its step.
    const signinOs = EXECUTORS.find(e => e.id === s.use)?.os ?? [];
    const narrowerSignin = !o.host && platforms.length > 0 && platforms.some(x => !signinOs.includes(x));
    push({
      // A chart's own sign-in says what it connects, its `why` under it; a provider's sign-in keeps its row's words.
      id: `signin-${id}`, kind: "action",
      ...(narrowerSignin ? { os: platforms.filter(x => signinOs.includes(x)) } : {}),
      // An optional sign-in (alta-chart §5) is offered on its step, never waited for: the install ends without it.
      ...(s.optional ? { optional: true } : {}),
      ...(chartSignins.has(id) ? { title: signinTitle(s.use, s.args ?? {}, id), ...(s.why ? { hint: s.why as T2 } : {}) } : { title: (s.why as T2) ?? t(`Sign in: ${id}`, `Connexion : ${id}`) }),
      ...(asked.inputs.length ? { inputs: asked.inputs } : {}),
      // The bot's own proof: the group is proven by the group step (placeGroup), once it is found.
      run: { do: s.use, args: { ...args, ...asked.args } }, check: s.proof,
    } as Step);
    owner = before;
  };
  // The group of the space a channel need goes to (RFC 0020 §8), routed to the instance's agent: the group the owner
  // created and added the bot to, found by the run, and a topic of its own for the agent, made by the bot (channel.group).
  const placeGroup = (n: string, prov: string, group: string) => {
    // A provider whose groups a runtime routes (the executor's `channel`); `inbox` has no group to connect.
    if (prov !== "telegram") return;
    // The agent that talks on this need (its `channel`), else the chart's first agent.
    const agent = (chart.agents ?? []).find(x => x.channel === `need:${n}`) ?? (chart.agents ?? [])[0];
    if (!agent) return;
    const space = o.space ?? "default";
    const g = runtimeName(space, group), ag = runtimeName(space, agent.id);
    const nm = (typeof agent.name === "string" ? agent.name : agent.name?.en) || agent.id;
    push({
      id: `need-${n}-group`, kind: "action",
      title: t(`Give ${nm} a topic in the Telegram group`, `Donner à ${nm} un sujet dans le groupe Telegram`),
      hint: t("In Telegram: create the group, add the bot, turn Topics on, make the bot an admin with “Manage topics”. Alta finds the group by itself; a group already found is used again.",
        "Dans Telegram : créer le groupe, y ajouter le bot, activer les sujets, rendre le bot admin avec « Gérer les sujets ». Alta trouve le groupe tout seul ; un groupe déjà trouvé sert de nouveau."),
      run: { do: "channel.group", args: { channel: prov, group: g, agent: ag, topic: "new", name: nm.slice(0, 64) } },
      check: { type: "channel", id: prov, group: g, agent: ag } as Check,
    } as Step);
  };
  // A provider already connected whose alive proof this chart carries (expandChart: `need-<provider>`): its sign-ins
  // stay steps of the plan, done while their proof holds, as a todo of that proof names one (alta.system/1 §6).
  const again = (b: Binding) => b.status === "bound" && !!b.provider && (c.proofs?.alive ?? []).some(a => a.id === `need-${b.provider}`);
  const placeNeed = (n: string) => {
    const b = bindings[n];
    if (!b || placed.has(`need-${n}`)) return;
    const st = needStep(c.id, b, words, needsOf(chart));
    if (!st) return;
    const before = owner;
    owner = `need:${n}`;
    push(st);
    // The provider's sign-ins (when it must be connected), then the sites of a browser, then the bind into the runtime.
    // A channel need that goes to a group of its space connects that group, once per space (RFC 0020 §8).
    const group = b.kind === "channel" ? o.talk?.[n] : undefined;
    if (group) { for (const ps of provider(b.provider)?.signins ?? []) placeSignin(ps.id, group); placeGroup(n, b.provider as string, group); }
    else if (connects(b) || again(b)) for (const ps of provider(b.provider)?.signins ?? []) placeSignin(ps.id, undefined, !connects(b));
    // The sites of a browser need (RFC 0038 §2): with the agent's own browser, a window of it opens on the site and the
    // owner signs in there (`browser.signin`: the password goes to the site only), proven by what the browser keeps
    // (`browser { site }`). With another browser, by hand (`human: external`), the owner's word proving it.
    for (const x of siteSignins(b)) {
      if (x.provider === SIGNIN_BROWSER) push({ id: `signin-${x.id}`, kind: "action", title: x.title, hint: x.hint,
        run: { do: "browser.signin", args: { site: x.site, ...(o.space && o.space !== "default" ? { space: o.space } : {}) } }, check: { type: "browser", site: x.site } as Check } as Step);
      else push({ id: `signin-${x.id}`, kind: "manual", human: "external", title: x.title, hint: x.hint } as Step);
    }
    // A mind's bind right after its need; the channel's default destination (RFC 0041) takes its place among the parts,
    // last, as its requirements say.
    const bp = expanded.get(bindPartId(n));
    if (bp && bp.do === "runtime.bind" && bp.args?.kind !== "channel") push(partStep(bp));
    owner = before;
  };
  const values = (chart.values ?? {}) as Record<string, Value>;
  const placeValue = (id: string, seen: string[] = []) => {
    const v = values[id];
    if (!v || placed.has(`value-${id}`) || seen.includes(id)) return;
    if (v.when) { placeValue(v.when.value, [...seen, id]); if (!o.asking && !valueUsed(v, chosen)) return; }
    // The value it can be made from is asked first: once that one is answered, this one has its answer (RFC 0018).
    for (const f of fromsOf(v)) { const x = valueSource(f); if (x !== undefined) placeValue(x, [...seen, id]); }
    owner = `value:${id}`;
    push(valueStep(c.id, id, v, given[id], words, suggested(id, v, o.sources)));
  };
  // The part `main` of a system chart comes with the value its name references (RFC 0003 §4); with a literal name,
  // with the consent.
  const mainRef = chart.kind === "system" ? refOf(chart.main?.name) : undefined;
  const partOwner = (id: string): PlanSelector => id !== MAIN_PART_ID || (chart.parts ?? []).some(p => p.id === id) ? `part:${id}`
    : mainRef !== undefined && Object.hasOwn(values, mainRef) ? `value:${mainRef}` : "consent";
  const bindIds = new Set(Object.keys(bindings).map(bindPartId));
  // Which agent gets a plugin installed alone is asked first: its servers are registered for that agent.
  if (Object.hasOwn(values, GUEST_VALUE)) placeValue(GUEST_VALUE);
  // The generated part `main` takes its place among the chart's parts, its value step right before it (RFC 0003 §8).
  for (const r of requiredCharts(c, chosen)) if (r.when) { placeValue(r.when.value); owner = "consent"; requireChart(r); }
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
  // An agent somebody talks with (its channel need asks for `reply`) gets a place of its own on that channel, once it is
  // there: without one, what is written on the channel goes to the main agent (RFC 0087). Offered, never waited for.
  const places = (o.runtime ? runtimeById(o.runtime) : RUNTIMES[0])?.places ?? [];
  for (const a of chart.agents ?? []) {
    const n = typeof a.channel === "string" ? /^need:(.+)$/.exec(a.channel)?.[1] : undefined, on = n !== undefined ? bindings[n]?.provider : undefined;
    if (!n || !on || !places.includes(on) || o.talk?.[n] || o.onMain?.includes(a.id) || !needsOf(chart)[n]?.features?.includes("reply")) continue;
    if (!applied.some(p => p.do === "agent.create" && p.args?.agent === a.id)) continue;
    const ag = o.space && o.space !== "default" ? runtimeName(o.space, a.id) : a.id;
    owner = `need:${n}`;
    push({ id: `place-${a.id}`, kind: "action", optional: true, ...placeWords(a, on, o.sources?.owner?.language),
      run: on === "telegram" || on === "whatsapp" ? { do: "channel.topics", args: { channel: on, ...(on === "whatsapp" ? { agents: ag } : {}) } } : { do: "channel.rooms", args: { channel: on } },
      check: { type: "channel", id: on, agent: ag } as Check } as Step);
  }
  // The channel's default destination (RFC 0041): after every part.
  for (const n of Object.keys(bindings)) {
    const bp = expanded.get(bindPartId(n));
    if (bp && bp.do === "runtime.bind" && bp.args?.kind === "channel") { owner = `need:${n}`; push(partStep(bp)); }
  }

  // 4. What a removed part of the revision replaced made, taken away (its inverse, with that revision's arguments): it
  // comes with the consent of the new revision. A part whose undo is `none`, or whose executor has no inverse, stays.
  owner = "consent";
  for (const p of o.retired ?? []) {
    const inv = INVERSE[p.do];
    if (!inv || p.undo === "none" || expanded.has(p.id)) continue;
    const args = { ...(p.args as Record<string, unknown> ?? {}) };
    if (inv === "agent.archive" || inv === "mcp.remove" || inv === "flow.remove" || inv === "alta.disconnect") args.chart = c.id;
    if (args.chart && o.space && o.space !== "default") args.space = o.space;
    mainArg(o.onMain, inv, args, chosen);
    spacedKey(o, c, inv, args);
    push({ id: `retire-${p.id}`, kind: "action", title: partTitle(p, args, true, c, o.agentNames), run: { do: inv, args } } as Step);
  }

  // 5. Ready: one check per proof; a chart with none is ready once installed.
  const ready = (c.proofs?.ready ?? []).filter(x => !("when" in (x as object)) || holds((x as { when?: never }).when, chosen));
  owner = "ready";
  // Its title names the chart and, when there are several, which proof of how many: "works" agrees with no plural title.
  const proofs = ready.length ? ready : [{ type: "chart", id: c.id }];
  proofs.forEach((k, i) =>
    push({ id: `ready-${i + 1}`, kind: "check", title: readyTitle(title, i + 1, proofs.length), check: inSpace(k as Check) } as Step));
  // In a space other than default, every check of the plan reads that space's instance (the consent's record, a value
  // or need answered, the charts it requires there): `runtimeCheck` adds `space` (RFC 0020 §5).
  return { c, chosen, title, steps: (o.space && o.space !== "default") || o.project || o.onMain?.length ? steps.map(s => (s.check ? { ...s, check: inSpace(s.check as Check) } as Step : s)) : steps };
}

/** The install plan of a chart (alta-chart §15): install, remove and, after `alta rollback`, rollback. */
export function installPlan(chart: Chart, o: PlanOptions = {}): InstallPlan {
  const { c, chosen, title, steps: planned } = installSteps(chart, o);
  const ofRelease = (s: Step) => s.check?.type === "chart" && (s.id === "consent" || /^(value|need|requires|member)-/.test(s.id));
  const steps = o.adding ? planned.map(s => (ofRelease(s) ? { ...s, check: { ...s.check, adding: true } as Check } : s)) : planned;

  // The removal: each part's inverse, in reverse order. A step is proven by its own run: the release being removed
  // notes each step that ran and ended well (`chart { id, undone }`, alta-chart §15).
  const undone = (step: string) => ({ type: "chart", id: c.id, undone: step, ...(o.project ? { space: o.space ?? "default", project: o.project } : o.space && o.space !== "default" ? { space: o.space } : {}) });
  const undo: Step[] = [];
  const parts = partOrder(c, chosen, o.host), ids = new Set(parts.map(p => p.id));
  for (const p of [...(o.left ?? []).filter(p => !ids.has(p.id)), ...parts].reverse()) {
    const inv = INVERSE[p.do];
    if (!inv || p.undo === "none") continue;
    const args = resolveRefs(p.args as Record<string, unknown>, chosen);
    const held = ownedByPart(p, args, c);
    if (held && o.keep?.[ownedKey(held)]) continue;   // another installed chart declares it too: it stays
    if (inv === "agent.archive" || inv === "mcp.remove" || inv === "flow.remove" || inv === "alta.disconnect") args.chart = c.id;
    if (args.chart && o.space && o.space !== "default") args.space = o.space;
    mainArg(o.onMain, inv, args, chosen);
    spacedKey(o, c, inv, args);
    undo.push({ id: `undo-${p.id}`, kind: "action", title: partTitle(p, args, true, c, o.agentNames), run: { do: inv, args }, check: undone(`undo-${p.id}`) } as Step);
  }
  // The last instance that uses a server of the space takes it away (RFC 0020 §9): its declarer was removed before it.
  for (const server of o.usedLast ?? []) {
    const args: Record<string, unknown> = { chart: c.id, server, ...(o.space && o.space !== "default" ? { space: o.space } : {}) };
    undo.push({ id: `undo-uses-${server}`, kind: "action", title: t(`Take the space's MCP server ${server} away`, `Retirer le serveur MCP ${server} de l'espace`), run: { do: "mcp.remove", args }, check: undone(`undo-uses-${server}`) } as Step);
  }
  const summary = o.archive
    ? t(`Each change is undone, the newest first. What an agent wrote is copied to the archive, in ${o.archive}/, before the runtime deletes the agent; each card says what goes to the archive and what the runtime deletes.`,
      `Chaque changement est défait, le plus récent d'abord. Ce qu'un agent a écrit est copié aux archives, dans ${o.archive}/, avant que le runtime efface l'agent ; chaque carte dit ce qui part aux archives et ce que le runtime efface.`)
    : t("Each change is undone, the newest first. What an agent wrote is copied to the archive before the runtime deletes the agent; each card says what goes to the archive and what the runtime deletes.",
      "Chaque changement est défait, le plus récent d'abord. Ce qu'un agent a écrit est copié aux archives avant que le runtime efface l'agent ; chaque carte dit ce qui part aux archives et ce que le runtime efface.");
  // A part with no inverse leaves on the machine what it made: the removal says which (a need's own connection aside: it
  // is the machine's, other charts use it).
  const kept = partOrder(c, chosen, o.host).filter(p => p.do !== "runtime.bind" && (!INVERSE[p.do] || p.undo === "none"))
    .map(p => (p.title as T2 | undefined) ?? (p.do === "project.kit" ? partTitle(p, (p.args ?? {}) as Record<string, unknown>) : t(p.id, p.id)));
  const stays = t(kept.length ? ` Stays on this machine as it was set: ${kept.map(k => k.en).join(", ")}.` : "",
    kept.length ? ` Reste sur cette machine tel que réglé : ${kept.map(k => k.fr ?? k.en).join(", ")}.` : "");
  // A secret stays in its file: another chart of the space may use the same one.
  const given = [...new Set(Object.values(c.signins ?? {}).filter(s => s.use === "flow.secret" && holds(s.when, chosen)).map(s => String(s.args?.name)))].join(", ");
  const left = t(given ? ` The passwords and keys given for its flows stay on this machine, in the secrets file of the flows of this space (${given}): remove their lines there when nothing else uses them.` : "",
    given ? ` Les mots de passe et clés donnés pour ses flows restent sur cette machine, dans le fichier de secrets des flows de cet espace (${given}) : y retirer leurs lignes quand rien d'autre ne s'en sert.` : "");
  return {
    chart: c.id, version: c.version, title, ...(c.summary ? { summary: c.summary as T2 } : {}),
    install: { title: t(`Install ${title.en}`, `Installer ${title.fr}`), summary: c.summary as T2, steps },
    remove: {
      title: t(`Uninstall ${title.en}`, `Désinstaller ${title.fr}`),
      summary: t(summary.en + stays.en + left.en, summary.fr + stays.fr + left.fr),
      steps: undo,
    },
    ...(o.rollback ? { rollback: {
      from: o.rollback.from,
      title: t(`Go back to ${title.en} ${c.version}`, `Revenir à ${title.fr} ${c.version}`),
      summary: t(`From ${o.rollback.from} back to ${c.version}: each part runs again as this version has it. What it replaces goes to the archive, never deleted.`,
        `De ${o.rollback.from} à ${c.version} : chaque partie tourne à nouveau comme cette version l'a. Ce qu'elle remplace part aux archives, jamais effacé.`),
      steps: [{
        id: "consent", kind: "choice", title: t("Go back to this version", "Revenir à cette version"),
        hint: t(`${title.en} goes back from ${o.rollback.from} to ${c.version}. Each change shows its own card before it runs.`,
          `${title.fr} revient de ${o.rollback.from} à ${c.version}. Chaque changement montre sa propre carte avant de tourner.`),
        choices: [{ id: "agree", label: t("I agree", "Je suis d'accord") }],
      } as Step, ...steps.filter(s => s.id !== "consent")],
    } } : {}),
  };
}

/**
 * The problems of a plan by the protocol's own step rules (`checkStep`, as steps generated from a chart): each step of
 * each section, said under `<chart>.<section>/<step id>`. Empty for every chart that passes `alta lint`, once its
 * values are answered (a part that runs with a value's answer waits for it: its value step comes first).
 */
export function planProblems(plan: InstallPlan): string[] {
  const p: string[] = [];
  const sections: [string, PlanSection | undefined][] = [["install", plan.install], ["remove", plan.remove], ["rollback", plan.rollback]];
  for (const [name, sec] of sections) {
    if (!sec) continue;
    const owner = { uid: `${plan.chart}.${name}`, steps: sec.steps };
    const ids = new Set<string>();
    for (const st of sec.steps) {
      if (ids.has(st.id)) p.push(`${owner.uid}/${st.id}: step id twice`);
      ids.add(st.id);
      checkStep(owner, st, p, 0.3, undefined, true);
    }
  }
  return p;
}

/** A step of the plan of a provider change: what it runs, `again` when the current revision has it with another run or proof. */
export interface ChangeStep { id: string; title: T2; again: boolean; run: { do: string; args: Record<string, unknown> } }
/**
 * The plan of a new revision that binds a need to another provider after the release is Ready (alta-chart §14, "A
 * provider changed after Ready"): the same version, files and values, other bindings. `line`: the consent line of the
 * new binding. `steps`: each step that runs something (a part, a sign-in, the bind into the runtime) whose run or proof
 * is not the same with the new bindings (`again`: its proof names the need, `part { inputs }` or `model { mind }`), or
 * that the new provider brings (its sign-ins). `widens`: what the new binding adds to what leaves the machine (§8,
 * "Widening"), and `services` those services. Pure: nothing is written, nothing runs.
 */
export interface ChangePlan { need: string; from?: string; to: string; line: T2; steps: ChangeStep[]; widens: string[]; services: ExternalService[] }

export function changePlan(chart: Chart, o: PlanOptions & { bindings: Record<string, Binding> }, next: Record<string, Binding>, need: string): ChangePlan {
  const same = (st: Step) => canonicalJson({ run: st.run ?? null, check: st.check ?? null });
  const before = new Map(installSteps(chart, o).steps.map(st => [st.id, same(st)]));
  const after = installSteps(chart, { ...o, bindings: next });
  const steps = after.steps.filter(st => st.run && st.id !== `need-${need}` && before.get(st.id) !== same(st)).flatMap(st => {
    const run = pick(st.run, (o.host ?? REF_HOSTS.local).os);
    return run ? [{ id: st.id, title: st.title as T2, again: before.has(st.id), run: { do: run.do, args: { ...run.args } } }] : [];
  });
  const given = { ...prefilled(chart.values as never, o.sources, o.values), ...(o.values ?? {}) };
  const services = (b: Record<string, Binding>) => servicesFor(chart, withBindings(withDefaults(chart.values as never, given), b));
  const was = services(o.bindings), now = services(next);
  const title = chart.title as T2, w = bindingWords(next[need]) as T2;
  return {
    need, ...(o.bindings[need]?.provider ? { from: o.bindings[need].provider } : {}), to: String(next[need]?.provider ?? ""),
    line: t(`${title.en}: ${w.en}`, `« ${title.fr} » : ${w.fr}`), steps,
    widens: externalWidenings({ external: { services: was } }, { external: { services: now } }),
    services: now.filter(x => !was.some(y => canonicalJson(y) === canonicalJson(x))),
  };
}


// ---- a bundle (RFC 0037): one consent for the members it installs, then one step per member, then its ready proofs.

const RISK_ORDER = ["low", "medium", "high", "critical"] as const;
const uniq = (xs: string[]) => [...new Set(xs)];

/**
 * The consent of a bundle: the sum of its members' (each member's own consent, computed by the caller for this space):
 * what each asks for, the highest risk and every reason once, each need line, what leaves the machine and what repairs
 * itself once. A member already installed at a version in its range is said to be here, and asks nothing.
 */
export function bundleConsent(chart: Chart, o: PlanOptions = {}): PlanConsent {
  const installed = o.installed ?? {};
  const chosen = bundleChosen(chart, o.without);
  const here = (id: string, range?: string) => !!installed[id] && satisfies(installed[id], range ?? ">=0.0.0");
  const titled = (id: string) => (o.members?.find(m => m.chart.id === id)?.chart.title as T2 | undefined) ?? { en: id, fr: id };
  const todo = chosen.filter(m => !here(m.id, m.version));
  const consents = todo.map(m => ({ m, c: o.members?.find(x => x.chart.id === m.id)?.consent }));
  const title = chart.title as T2;
  const asks = { en: [] as string[], fr: [] as string[] };
  for (const { m, c } of consents) {
    const tt = titled(m.id);
    asks.en.push(`${tt.en}: ${c?.asks.en.join("; ") || "nothing on this machine"}`);
    asks.fr.push(`${tt.fr} : ${c?.asks.fr.join(" ; ") || "rien sur cette machine"}`);
  }
  for (const m of chosen.filter(x => here(x.id, x.version))) { asks.en.push(`${titled(m.id).en}: already here`); asks.fr.push(`${titled(m.id).fr} : déjà là`); }
  const all = consents.map(x => x.c).filter((c): c is PlanConsent => !!c);
  const level = RISK_ORDER[Math.max(0, ...all.map(c => RISK_ORDER.indexOf(c.risk.level)))];
  const reasons = all.flatMap(c => c.risk.reasons).filter((r, i, xs) => xs.findIndex(y => y.rule === r.rule && y.en === r.en) === i);
  const risk: Risk = { level, reasons };
  const join = (pick: (c: PlanConsent) => { en: string[]; fr: string[] }) => ({ en: uniq(all.flatMap(c => pick(c).en)), fr: uniq(all.flatMap(c => pick(c).fr)) });
  const needLines = join(c => c.needLines), online = join(c => c.online), repairs = join(c => c.repairs), mcp = join(c => c.mcp), knowledge = join(c => c.knowledge), threads = join(c => c.threads), talk = join(c => c.personalize);
  const rl = riskLines(risk);
  const para = (xs: string[]) => (xs.length ? `\n\n${xs.join("\n")}` : "");
  const left = chosen.length < bundleChosen(chart).length || (chart.requires?.charts ?? []).length > chosen.length
    ? { en: `\n\nLeft out: ${(chart.requires?.charts ?? []).filter(r => !chosen.some(m => m.id === r.id)).map(r => titled(r.id).en).join(", ")}.`, fr: `\n\nLaissé de côté : ${(chart.requires?.charts ?? []).filter(r => !chosen.some(m => m.id === r.id)).map(r => titled(r.id).fr).join(", ")}.` }
    : { en: "", fr: "" };
  return {
    title: t("What this asks for", "Ce que ça demande") as T2,
    text: t(`${title.en} installs ${count(chosen.length, "chart", "charts")}, each as its own instance of this space:\n${asks.en.map(x => `- ${x}`).join("\n")}${left.en}\n\nEach change shows its own card before it runs.${para(needLines.en)}${all.length ? `\n\n${rl.en.join("\n")}` : ""}${para(mcp.en)}${para(knowledge.en)}${para(threads.en)}${para(talk.en)}${para(online.en)}${para(repairs.en)}`,
      `« ${title.fr} » installe ${count(chosen.length, "chart", "charts")}, chacun comme sa propre instance de cet espace :\n${asks.fr.map(x => `- ${x}`).join("\n")}${left.fr}\n\nChaque changement montre sa propre carte avant de tourner.${para(needLines.fr)}${all.length ? `\n\n${rl.fr.join("\n")}` : ""}${para(mcp.fr)}${para(knowledge.fr)}${para(threads.fr)}${para(talk.fr)}${para(online.fr)}${para(repairs.fr)}`) as T2,
    asks, risk, needs: all.flatMap(c => c.needs).filter((n, i, xs) => xs.findIndex(y => y.need === n.need && y.provider === n.provider) === i),
    needLines, online, mcp, knowledge, threads, personalize: talk, repairs,
  };
}

/**
 * The install steps of a bundle: its consent (accepting writes the bundle's release and one release per member to
 * install, as if each member's own consent were given), one step `member-<id>` per member, proven by its release
 * (`chart { id, version }`; each member then goes on with its own plan, in its own page), then the generated ready
 * proofs. Nothing of its own runs.
 */
function bundleSteps(chart: Chart, o: PlanOptions) {
  const title = chart.title as T2;
  const consent = bundleConsent(chart, o);
  const inSpace = (k: Check): Check => (o.space && o.space !== "default" ? { ...k, space: o.space } as Check : k);
  const steps: Step[] = [{ id: "consent", kind: "choice", title: consent.title, hint: consent.text, choices: [{ id: "agree", label: t("I agree", "Je suis d'accord") }], check: inSpace({ type: "chart", id: chart.id } as Check), selector: "consent" } as Step];
  for (const m of bundleChosen(chart, o.without)) {
    const tt = (o.members?.find(x => x.chart.id === m.id)?.chart.title as T2 | undefined) ?? { en: m.id, fr: m.id };
    steps.push({ id: `member-${m.id}`, kind: "check", title: t(`Install ${tt.en}`, `Installer « ${tt.fr} »`), check: inSpace({ type: "chart", id: m.id, ...(m.version ? { version: m.version } : {}) } as Check), selector: `member:${m.id}` } as Step);
  }
  const proofs = bundleReady(chart);
  proofs.forEach((k, i) => steps.push({ id: `ready-${i + 1}`, kind: "check", title: readyTitle(title, i + 1, proofs.length), check: inSpace(k), selector: "ready" } as Step));
  return { c: chart, chosen: {} as Record<string, unknown>, title, steps };
}
