// Checks, the proofs of a step or a chart, and the closed list of their types. Here: the fields each type takes
// (`checkProblems`, rule `check.*`), the result the server returns for one, and the stable key a check is run once by.
// A check is read-only: it never runs anything and its result never carries a value read from the machine.
//
// The protocol's own types are CHECK_TYPE_IDS. An app adds the types only it can answer (what its renderer holds) with
// `registerCheckType`, in code, at its composition points (RFC 0008): never from a file, so the list stays closed to
// downloads. A type that neither the protocol nor a registered app knows is refused (rule `check.type`); when an entry
// announced that an app of its package adds it (`announceCheckTypes`), the message names that entry.

import { SIGNIN_TOOL_IDS, signinTool } from "../runs/signin";
import { isRange } from "../charts/semver";
import { ALERT_PROVIDERS } from "../charts/needs";
import { EXTENSION_ID } from "../charts/extensions";
import { KIT_IDS } from "../projects/kits";

export interface Check { type: string; [k: string]: unknown }
// 0.1 types: config, file, answer, skill, automation, service, script, identity, module.
// 0.2 types: task {id}, bin, signin {tool} (or {mind}), model {mind, primary?} (RFC 0028 §4: primary, the runtime's
// default model; without it, the runtime can think with the mind).
// `signin` takes live: true too: the account answers now.
// 0.3 types: bin {name}, permission {name}, channel {id, state?, live?}, account {service, scope?, live?}, backup {maxAgeHours?,
// restoreTested?}, host {mode}, part {id} (a part of the Alta install is applied), fresh {} (the fresh start's marker:
// a previous install was set aside, or the install's clean-start note; engine/STEPS.md §7).
// Agent Charts: agent {id}, chart {id, version? | value? | need? | undone?, adding?}, service {id} (next to {url}), automation {key, ranWithinHours?}.
// Runtimes (alta-runtime §4): runtime {id, state?: installed | alive}.
// Voice (alta-runtime §4): transcription {local: true} (the bound runtime transcribes voice notes on this machine).
// Telling (alta-chart §13, RFC 0004 §5h): alert {provider} (the owner's alert channel file names that provider).
// Memory: embeddings {provider} (the embeddings model the memory indexes with is on this machine; not the mind); rerank {provider}
// (the memory's search is ranked by that provider: the setting says so, and its key is there).
// memory {provider?, upkeep?} (gbrain is installed, holds a brain and has its models: what the part's marker cannot say).
// The engine's rules: instructions {} (every block of the engine's templates is in the main agent's instructions file).
// The engine's automations: automations {state: current | allowed} (they have the text of the engine's templates; their agents
// may run the commands their chart names).

/** Permissions of the runtime's app on this Mac a `permission` check reads. */
export const PERMISSIONS = ["microphone", "speech", "accessibility", "screen", "notifications", "camera", "location"] as const;
/** Accounts an `account` check reads, and the scopes it can ask for. */
export const ACCOUNT_SCOPES: Readonly<Record<string, readonly string[]>> = { google: ["gmail", "calendar", "search_console", "analytics", "gmail_send"] };
/**
 * What a `channel` check reads (RFC 0041): `configured` (an account), `paired` (no pairing request waits), `default` (the
 * runtime sends the messages no conversation asked for, automations and alerts, to the person paired on that channel).
 */
export const CHANNEL_STATES = ["configured", "paired", "default"] as const;
/** What an `automations` check reads (RFC 0078). */
export const AUTOMATIONS_STATES = ["current", "allowed"] as const;
/** The id of a step of a chart's removal (core/charts/plan.ts: `undo-<part id>`, `undo-uses-<server>`), as `chart { id, undone }` names it. */
export const UNDO_STEP = /^undo-[a-z0-9][a-z0-9-]{0,63}$/;
/** A program name of a `bin` check (found by the server's lib/bins.mjs). */
export const BIN_NAME = /^[a-z0-9][a-z0-9._+-]{0,63}$/;
/** The parts of the Alta install a `part` check reads (engine/STEPS.md; the executors' ALTA_PARTS). */
export const INSTALL_PARTS = ["machine", "mind", "tools", "memory", "agents", "map", "modules", "upkeep"] as const;
/**
 * The inputs a part of the Alta install is applied with, that its marker keeps (engine/STEPS.md §4): `alta-step
 * --model`, `--channel`, `--embeddings`, `--rerank` and `--database`. A `part` check may name them (`inputs`): it passes only when the part was applied with them.
 */
export const PART_INPUTS = ["model", "channel", "embeddings", "rerank", "database"] as const;
const CHANNEL_ID = /^[a-z][a-z0-9-]{1,31}$/;
/** A site a `browser` check reads and `browser.signin` opens: one host name, lower case, no port, no wildcard. */
export const BROWSER_SITE = /^(?=.{3,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

/** The minds a Daemon can think with, as checks and executors name them (the mind providers of core/charts/needs.ts). */
export const MINDS = ["claude", "codex", "gemini", "antigravity", "local"] as const;
export type Mind = (typeof MINDS)[number];
/** The providers an `embeddings` check names: the providers of the need kind `embeddings` (core/charts/needs.ts,
 *  tested equal). `EMBEDDINGS_MODELS`: the model of the local one, the model the memory part pulls and indexes with
 *  (engine/scripts/install/alta-bootstrap `OLLAMA_EMBED`, tested equal); a cloud provider's model is the memory's own. */
export const EMBEDDINGS_PROVIDERS = ["ollama", "openai", "voyage"] as const;
/** The providers a `rerank` check names: the providers of the need kind `rerank` (RFC 0066, tested equal). */
export const RERANK_PROVIDERS = ["memory-order", "voyage-rerank"] as const;
/** The providers a `database` check names: the providers of the need kind `database` (core/charts/needs.ts, tested
 *  equal). `DATABASE_FEATURES`: what it may ask the database to offer (the need's features). */
export const DATABASE_PROVIDERS = ["postgres-own", "postgres-existing"] as const;
export const DATABASE_FEATURES = ["vector"] as const;
/** A database's name, as a check or the engine writes it. */
export const DATABASE_NAME = /^[a-z][a-z0-9_]{0,30}$/;
export const EMBEDDINGS_MODELS: Readonly<Partial<Record<(typeof EMBEDDINGS_PROVIDERS)[number], string>>> = { ollama: "qwen3-embedding:0.6b" };
/** Minds signed in through their own command line tool (`signin` check, `llm.signin` executor). */
export const SIGNIN_MINDS: readonly Mind[] = ["claude", "codex"];
/**
 * The protocol's check types: those the renderer answers from what it holds (answer, host) and the server's table
 * (server/checks/index.mjs, tested equal), plus `probe` (the system's measures) and `script` (bridged to another type).
 * An app's own types are added by `registerCheckType` (`checkTypeIds()` lists both). An unknown type would never be
 * proven: `checkProblems` refuses it (rule `check.type`).
 */
export const CHECK_TYPE_IDS = [
  "answer", "host",
  "identity", "module", "automation", "config", "file", "skill", "service", "task", "signin", "model",
  "bin", "permission", "channel", "account", "backup", "part", "fresh", "probe", "script",
  // Agent Charts (docs/standards/alta-chart-extensions-0.2.md §19): an agent is in the runtime's list; a chart is installed; a
  // need of a chart is met (its bound provider's own proof); a runtime is installed or alive (alta-runtime §4).
  "agent", "chart", "need", "runtime",
  // A flow is among the flows of the machine, approved as it is now (alta-flow-0.1 §7).
  "flow",
  // A secret a flow's service names is set on this machine, its value never read out (RFC 0071).
  "flow-secret",
  // An MCP server is registered in the runtime, on (alta-chart-extensions-0.2 §10a; alta-runtime §4).
  "mcp",
  // Voice notes are transcribed on this machine by the bound runtime (alta-runtime §4).
  "transcription",
  // The agent's own browser keeps a session for a site (RFC 0038 §2): the bound runtime reads its cookies' expiry only.
  "browser",
  // The owner's alert channel is set, to a provider (alta-chart §13, "Telling").
  "alert",
  // Every check of a list passes (one list, never nested): declared by an author, and what the install plan builds for
  // the step of a chart's part (its first proof and those that name a need).
  "all",
  // The embeddings model the memory indexes with is on this machine (server/checks/embeddings.mjs).
  "embeddings",
  // The memory is there and can work: its program, its brain, its models (server/checks/memory.mjs, RFC 0077).
  "memory",
  // Who ranks what the memory's search finds (server/checks/rerank.mjs, RFC 0066).
  "rerank",
  // The database a need is bound to answers and lets Alta in (server/checks/database.mjs, RFC 0015).
  "database",
  // An instance's Alta server: the runtime holds it, the owner's server holds a token for the instance (RFC 0020 §6).
  "alta-mcp",
  // A project instance's folder (RFC 0029 §4): it still exists and is a git work tree; its kit is in place and consistent.
  "project", "project-kit",
  // The engine's rules are in the main agent's instructions file, as its templates say (server/checks/instructions.mjs).
  "instructions",
  // The owner's disk has room left (server/checks/disk.mjs, RFC 0074).
  "disk",
  // The engine's own automations against its templates (server/checks/automations.mjs, RFC 0078).
  "automations",
] as const;

/** Result of one check, as the server returns it. Never carries a value read from the machine. */
export interface CheckResult {
  status: "pass" | "fail" | "unverifiable"; detail: string;
  /**
   * Why it fails, as a word: "not-installed", the program is missing (a renderer says it to the owner in their
   * language); "outdated", what is there works and waits for the version Alta ships: an update, not a breakdown
   * (the guard's incident, alta-chart §13); "stopped", a channel that is set up and signed in, and that does not run
   * (its sign-in still holds: nobody signs in again for it).
   */
  reason?: "not-installed" | "outdated" | "stopped";
  /** Until when a session is kept, as the check read it (the check `browser`, RFC 0038 §2): an ISO date, never a value of the session. */
  expires?: string;
  /**
   * What to do when it does not pass, in the owner's words (en, fr): the server fills it with `checkFix` when the check
   * itself says nothing more precise. A screen shows it in place of a bare "not yet", so the screen alone is enough.
   */
  fix?: FixText;
}
/** A sentence in both languages of the app, never addressed to "you" (the screens' impersonal register). */
export interface FixText { en: string; fr: string }

const AGAIN = { en: "then check again.", fr: "puis vérifier à nouveau." };
const fx = (en: string, fr: string): FixText => ({ en: `${en} ${AGAIN.en}`, fr: `${fr} ${AGAIN.fr}` });
const word = (x: unknown) => String(x ?? "").replace(/[^A-Za-z0-9._ -]/g, "").slice(0, 40);

/**
 * What to do when a check does not pass, from its type, its fields and its result (never a value read from the
 * machine). One sentence per type the charts use, then a sentence for any other type. Unverifiable: nothing is proven
 * either way, so the sentence says to check again later. Pass: nothing to do.
 */
export function checkFix(c: Check, r: Pick<CheckResult, "status" | "detail" | "reason">): FixText | undefined {
  if (r.status === "pass") return undefined;
  if (r.status === "unverifiable") return {
    en: "This could not be checked right now: something it reads did not answer. Check again in a moment.",
    fr: "Impossible de le vérifier pour l'instant : ce qu'il lit n'a pas répondu. Vérifier à nouveau dans un moment.",
  };
  // A list: what the entry that failed says (its index is the start of the detail, server/checks/all.mjs).
  if (c.type === "all" && Array.isArray(c.of)) {
    const m = /^of\[(\d+)\] [^:]*: ([\s\S]*)$/.exec(r.detail ?? "");
    const sub = m ? (c.of as Check[])[Number(m[1])] : undefined;
    if (sub && sub.type !== "all") return checkFix(sub, { ...r, detail: m![2] });
  }
  const name = word(c.name ?? c.id ?? c.tool);
  if (r.reason === "not-installed") return fx(`${name || "The program"} is not installed on this machine. Run the install step above again,`, `${name || "Le programme"} n'est pas installé sur cette machine. Relancer l'étape d'installation au-dessus,`);
  switch (c.type) {
    case "bin": return fx(`${name} is not installed on this machine. Run the install step above again,`, `${name} n'est pas installé sur cette machine. Relancer l'étape d'installation au-dessus,`);
    case "module": return fx(`The ${name} module is not running. Run its install step above again,`, `Le module ${name} ne tourne pas. Relancer son étape d'installation au-dessus,`);
    case "part": return fx("This part of the install is not applied yet. Run its step above again,", "Cette partie de l'installation n'est pas encore appliquée. Relancer son étape au-dessus,");
    case "instructions": return fx("The main agent's instructions lack some of Alta's rules. The guard puts them back by itself; a section edited by hand or broken markers are fixed by hand, or with the agents step above,", "Les consignes de l'agent principal n'ont pas toutes les règles d'Alta. La garde les remet d'elle-même ; une section modifiée à la main ou des balises cassées se corrigent à la main, ou avec l'étape des agents au-dessus,");
    case "skill": return c.agent !== undefined
      ? fx(`The agent ${word(c.agent)} does not have the ${name} skill yet. Run the step that creates the agent again,`, `L'agent ${word(c.agent)} n'a pas encore la compétence ${name}. Relancer l'étape qui crée l'agent,`)
      : fx(`The assistant does not have the ${name} skill yet. Run the install step above again,`, `L'assistant n'a pas encore la compétence ${name}. Relancer l'étape d'installation au-dessus,`);
    case "mcp": return fx(`The MCP server ${String(c.server ?? "")} is not connected to the runtime. Run the step that connects it again,`, `Le serveur MCP ${String(c.server ?? "")} n'est pas branché au runtime. Relancer l'étape qui le branche,`);
    case "alta-mcp": return fx("Alta's tools are not connected for this chart. Run the step that connects them again,", "Les outils d'Alta ne sont pas branchés pour ce chart. Relancer l'étape qui les branche,");
    case "project": return fx("The project's folder is missing, or is not a git work tree any more. Put it back where it was registered (or register it again),", "Le dossier du projet manque, ou n'est plus un dépôt git. Le remettre là où il a été enregistré (ou l'enregistrer à nouveau),");
    case "project-kit": return fx("The kit is not in place in the project's folder, or its files are not consistent. Run the step that installs it again,", "Le kit n'est pas en place dans le dossier du projet, ou ses fichiers ne sont pas cohérents. Relancer l'étape qui l'installe,");
    case "flow": return fx(`The flow ${name} is not on this machine, or its files changed since they were approved. Run the step that adds it again,`, `Le flow ${name} n'est pas sur cette machine, ou ses fichiers ont changé depuis leur approbation. Relancer l'étape qui l'ajoute,`);
    case "flow-secret": return fx("This password or key is not given yet. Type it in its step above,", "Ce mot de passe ou cette clé n'est pas encore donné. Le taper dans son étape au-dessus,");
    case "database": return fx("The database does not answer, or does not let Alta in. Run the step that sets it up again,", "La base de données ne répond pas, ou ne laisse pas entrer Alta. Relancer l'étape qui la met en place,");
    case "memory": return fx("The memory is not complete: its program, its data or one of its models is missing. Run the step that sets it up again,", "La mémoire n'est pas complète : son programme, ses données ou un de ses modèles manque. Relancer l'étape qui la met en place,");
    case "agent": return fx(`The ${name} agent is not in the assistant yet. Run the step that creates it again,`, `L'agent ${name} n'est pas encore dans l'assistant. Relancer l'étape qui le crée,`);
    case "account": {
      const scope = c.scope === "gmail" ? { en: "Gmail", fr: "Gmail" } : c.scope === "calendar" ? { en: "Calendar", fr: "l'agenda" } : null;
      if (c.scope === "gmail_send" && /connected/.test(r.detail) && !/no .*account/.test(r.detail))
        return fx("The account is connected, but sending mail is not allowed yet. Do the step that allows it again,", "Le compte est branché, mais l'envoi de mails n'est pas encore autorisé. Refaire l'étape qui l'autorise,");
      if (scope && /connected/.test(r.detail) && !/no .*account/.test(r.detail))
        return fx(`The account is connected, but ${scope.en} did not answer. Do the account's connection step again and allow ${scope.en},`, `Le compte est branché, mais ${scope.fr} n'a pas répondu. Refaire l'étape de connexion du compte en autorisant ${scope.fr},`);
      return fx("No account is connected yet. Do the account's connection step above again,", "Aucun compte n'est encore branché. Refaire l'étape de connexion du compte au-dessus,");
    }
    case "signin": return fx("Not signed in yet. Do the sign-in step above again,", "Pas encore connecté. Refaire l'étape de connexion au-dessus,");
    case "model": return fx("The assistant does not think with the chosen AI yet. Do the step that connects it again,", "L'assistant ne pense pas encore avec l'IA choisie. Refaire l'étape qui la branche,");
    case "service": return { en: "The service does not answer. It may still be starting: check again in a minute. If it stays so, run the install step above again.", fr: "Le service ne répond pas. Il démarre peut-être encore : vérifier à nouveau dans une minute. Si ça dure, relancer l'étape d'installation au-dessus." };
    case "automation": return { en: "The automation is off, or has not run yet. Turn it on with its step above; its first run can wait until its next scheduled time.", fr: "L'automatisation est éteinte, ou n'a pas encore tourné. L'allumer avec son étape au-dessus ; son premier passage peut attendre son prochain horaire." };
    case "file": return fx("A file the install writes is missing. Run the install step above again,", "Un fichier que l'installation écrit manque. Relancer l'étape d'installation au-dessus,");
    case "chart":
      // A value or a need of an installed chart: answered in its own step, not by installing anything.
      if (c.value !== undefined) return fx("This answer is not given yet. Give it in its step above,", "Cette réponse n'est pas encore donnée. La donner dans son étape au-dessus,");
      if (c.need !== undefined) return fx("This choice is not made yet. Make it in its step above,", "Ce choix n'est pas encore fait. Le faire dans son étape au-dessus,");
      if (c.undone !== undefined) return fx("This step of the removal has not run yet. Run it with its step above,", "Cette étape du retrait n'a pas encore tourné. La lancer avec son étape au-dessus,");
      return fx(`${name || "A chart"} is not installed yet. Install it first,`, `${name || "Un chart"} n'est pas encore installé. L'installer d'abord,`);
    case "backup":
      if (c.restoreTested === true) return fx("The restore test has not passed yet. Run it with its step above,", "Le test de restauration n'est pas encore passé. Le lancer avec son étape au-dessus,");
      return fx("No recent backup yet. Run a backup with its step above,", "Pas de sauvegarde récente. En lancer une avec son étape au-dessus,");
    case "automations": return c.state === "allowed"
      ? fx("A new version of Alta's agents needs one more command. It waits for an agreement: run the agents step above again,", "Une nouvelle version des agents d'Alta a besoin d'une commande de plus. Elle attend un accord : relancer l'étape des agents au-dessus,")
      : fx("Some of Alta's automations have the text of an earlier version. The guard updates them by itself,", "Des automatisations d'Alta ont le texte d'une version précédente. La garde les met à jour toute seule,");
    case "disk": return fx("The disk is almost full, and programs stop when they can write nothing. Empty the bin or remove large files,", "Le disque est presque plein, et les programmes s'arrêtent quand ils ne peuvent plus écrire. Vider la corbeille ou retirer de gros fichiers,");
    case "browser": return fx("The agent's browser keeps no session for this site, or it ended. Sign in again with its step above,", "Le navigateur de l'agent ne garde pas de session pour ce site, ou elle a pris fin. Se reconnecter avec son étape au-dessus,");
    case "channel": return fx("The channel is not connected yet. Do its connection step above again,", "Le canal n'est pas encore branché. Refaire son étape de connexion au-dessus,");
    case "permission": return fx("The permission is not given yet. Allow it in System Settings, Privacy & Security,", "L'autorisation n'est pas encore donnée. L'accorder dans Réglages Système, Confidentialité et sécurité,");
    default: return fx("Not in place yet. Do the step above again,", "Pas encore en place. Refaire l'étape au-dessus,");
  }
}

/**
 * Who answers a check: the renderer, from what it already holds (the owner's answers, the host it was given); the
 * owner's server, by reading the machine; or the renderer when it holds what the check reads, else the server.
 */
export type CheckAnsweredBy = "renderer" | "server" | "renderer-or-server";

/**
 * A check type an app adds (RFC 0008): what only that app can answer, such as what its renderer holds. Registered in
 * code by the app's composition points (`registerCheckType`), never by a file. An app's check is never a chart's proof:
 * a proof reads the machine (core/charts/chart.ts).
 */
export interface AppCheckType {
  type: string;
  /** The app's id, dotted lower-case words (an extension id, core/charts/extensions.ts): `acme.notes`. */
  app: string;
  /** The module that registers it, named when a check of this type is met where it is not registered. */
  entry: string;
  answeredBy: CheckAnsweredBy;
  /** The problems of the fields of one check of this type, each written `<at>: <type> check …` (rule `check.<type>`). */
  problems?(at: string, c: Check): string[];
  /** The variants of its sentence (core/system/titles.ts, `system.check.<type>[.<variant>]`): "" alone by default. */
  sentences?: readonly string[];
  /** The variant of a check's sentence, from the optional fields it has. */
  variant?(c: Check): string;
  /** Words for a field its sentence names when the check leaves it out (`{ min: "1" }`). */
  defaults?: Readonly<Record<string, string>>;
}

/** Checks resolved by the renderer from what it holds, the protocol's and the registered apps' (an app adds to it); the
 *  server never runs those answered by the renderer alone. */
export const RENDERER_CHECKS = new Set<string>(["answer", "host"]);

const APP_TYPES = new Map<string, AppCheckType>();
const ANNOUNCED = new Map<string, { app: string; entry: string }>();
const TYPE_ID = /^[a-z][a-z0-9-]{1,31}$/;
const isProtocolType = (t: string) => (CHECK_TYPE_IDS as readonly string[]).includes(t);

/** Registers an app's check type (its composition points do: the server, the CLI, the SDK). A second registration of
 *  the same type by the same app replaces it; a protocol type, or one another app registered, is refused. */
export function registerCheckType(def: AppCheckType): void {
  if (!TYPE_ID.test(def.type)) throw new Error(`${def.type} is not a check type id (${TYPE_ID})`);
  if (isProtocolType(def.type)) throw new Error(`${def.type} is a check type of the protocol`);
  if (!EXTENSION_ID.test(def.app)) throw new Error(`${def.app} is not an app id (${EXTENSION_ID})`);
  const had = APP_TYPES.get(def.type);
  if (had && had.app !== def.app) throw new Error(`${def.type} is registered by ${had.app}`);
  APP_TYPES.set(def.type, def);
  if (def.answeredBy === "server") RENDERER_CHECKS.delete(def.type);
  else RENDERER_CHECKS.add(def.type);
}
/** Removes a registered check type (tests). */
export function unregisterCheckType(type: string): void {
  if (!APP_TYPES.delete(type)) return;
  RENDERER_CHECKS.delete(type);
}
/** The check types the apps registered here. */
export const registeredCheckTypes = (): readonly AppCheckType[] => [...APP_TYPES.values()];
/** The registered app check type of that name, or undefined (a protocol type, or unknown here). */
export const appCheckType = (type: string): AppCheckType | undefined => APP_TYPES.get(type);
/** Every check type known here: the protocol's, then the registered apps'. */
export const checkTypeIds = (): string[] => [...CHECK_TYPE_IDS, ...APP_TYPES.keys()];
/** Who answers a check type known here (the protocol's: `answer` the renderer, `host` either, the others the server). */
export function answeredBy(type: string): CheckAnsweredBy | undefined {
  if (type === "answer") return "renderer";
  if (type === "host") return "renderer-or-server";
  if (isProtocolType(type)) return "server";
  return APP_TYPES.get(type)?.answeredBy;
}
/** Whether a check type is known here (the protocol's, or a registered app's). */
export const isCheckType = (type: string): boolean => isProtocolType(type) || APP_TYPES.has(type);

/**
 * Says which entry registers an app's check types, before (or without) importing it: a package that ships the app
 * announces them, so that a check of such a type met where the app is not registered is refused with the entry to
 * import. Announcing changes nothing else: the type stays unknown until the app registers it.
 */
export function announceCheckTypes(app: string, entry: string, types: readonly string[]): void {
  for (const t of types) if (!isProtocolType(t)) ANNOUNCED.set(t, { app, entry });
}

/** Why a check type is refused here: unknown, or an app's that is not registered (and the entry that registers it). */
function unknownType(type: string): string {
  const a = ANNOUNCED.get(type);
  return a ? `unknown check type ${type}: a check type of the app ${a.app}, not registered here (import ${a.entry} to register it)` : `unknown check type ${type}`;
}

/** A stable key for a check: the same check in two steps is run once. */
export function checkKey(c: Check): string {
  return JSON.stringify(Object.keys(c).sort().reduce((o, k) => ({ ...o, [k]: c[k] }), {} as Record<string, unknown>));
}

/** An address an `mcp` check compares with the runtime's: https, or http on this machine's loopback; no user name. */
function mcpUrlOk(v: unknown): boolean {
  if (typeof v !== "string" || v.length > 512) return false;
  try {
    const u = new URL(v);
    return !u.username && !u.password && (u.protocol === "https:" || (u.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(u.hostname)));
  } catch { return false; }
}

/**
 * Problems of one check against the closed list of check types (the protocol's and the registered apps') and the
 * fields each type takes (rule `check.*`). Used by any file that holds steps and by the proofs of a chart
 * (core/charts/chart.ts).
 */
export function checkProblems(at: string, c: Check): string[] {
  const p: string[] = [];
  if (!c || typeof c !== "object") return [`${at}: a check needs a type`];
  if (typeof c.type !== "string" || !isCheckType(c.type)) p.push(`${at}: ${typeof c.type === "string" ? unknownType(c.type) : "a check needs a type"}`);
  const app = typeof c.type === "string" ? APP_TYPES.get(c.type) : undefined;
  if (app?.problems) p.push(...app.problems(at, c));
  if (c.type === "signin") {
    const byTool = c.tool !== undefined, byMind = c.mind !== undefined;
    if (byTool === byMind || (byTool && !SIGNIN_TOOL_IDS.includes(String(c.tool))) || (byMind && !(SIGNIN_MINDS as readonly unknown[]).includes(c.mind))) {
      p.push(`${at}: signin check needs tool ${SIGNIN_TOOL_IDS.join(", ")} (or mind ${SIGNIN_MINDS.join(" or ")}), one of them`);
    } else if (c.live === true && !signinTool(c.tool ?? c.mind)?.live) p.push(`${at}: ${String(c.tool ?? c.mind)} has no question to ask its account live: leave live out`);
  }
  // live: the account answers now, asked to its provider, not only something kept on the machine.
  if ((c.type === "signin" || c.type === "channel" || c.type === "account") && c.live !== undefined && c.live !== true) p.push(`${at}: ${c.type} check takes live: true or nothing`);
  if (c.type === "model" && !(MINDS as readonly unknown[]).includes(c.mind)) p.push(`${at}: model check needs mind ${MINDS.join(", ")}`);
  if (c.type === "model" && c.primary !== undefined && typeof c.primary !== "boolean") p.push(`${at}: model check takes primary: true or false`);
  if (c.type === "bin" && !BIN_NAME.test(String(c.name ?? ""))) p.push(`${at}: bin check needs a program name`);
  if (c.type === "permission" && !(PERMISSIONS as readonly unknown[]).includes(c.name)) p.push(`${at}: permission check needs name ${PERMISSIONS.join(", ")}`);
  if (c.type === "channel" && (!CHANNEL_ID.test(String(c.id ?? "")) || (c.state !== undefined && !(CHANNEL_STATES as readonly unknown[]).includes(c.state)))) p.push(`${at}: channel check needs an id and a state of ${CHANNEL_STATES.join(", ")}`);
  // A channel group of a space (RFC 0020 §8): its runtime name, `<talk id>` in default, `<space>--<talk id>` elsewhere.
  if (c.type === "channel" && c.group !== undefined && (typeof c.group !== "string" || !/^[a-z][a-z0-9-]{0,63}$/.test(c.group))) p.push(`${at}: a channel check's group is the runtime name of a channel group of a space`);
  // With `group`, `agent`: that agent's route in the group (its topic, or the whole group), by the agent's runtime name.
  if (c.type === "channel" && c.agent !== undefined && (c.group === undefined || typeof c.agent !== "string" || !/^[a-z][a-z0-9-]{0,63}$/.test(c.agent))) p.push(`${at}: a channel check's agent is an agent's runtime name, with a group`);
  if (c.type === "account") {
    const scopes = ACCOUNT_SCOPES[String(c.service)];
    if (!scopes || (c.scope !== undefined && !scopes.includes(String(c.scope)))) p.push(`${at}: account check needs service ${Object.keys(ACCOUNT_SCOPES).join(", ")} and a scope it has`);
  }
  if (c.type === "backup" && ((c.maxAgeHours !== undefined && !(typeof c.maxAgeHours === "number" && c.maxAgeHours > 0 && c.maxAgeHours <= 24 * 366))
    || (c.restoreTested !== undefined && c.restoreTested !== true))) p.push(`${at}: backup check takes maxAgeHours (hours, more than 0) and restoreTested (true)`);
  if (c.type === "automations" && !(AUTOMATIONS_STATES as readonly unknown[]).includes(c.state)) p.push(`${at}: automations check needs state ${AUTOMATIONS_STATES.join(" or ")}`);
  if (c.type === "disk" && !(typeof c.minFreeGb === "number" && c.minFreeGb > 0 && c.minFreeGb <= 1000)) p.push(`${at}: disk check needs minFreeGb: gigabytes, more than 0 and 1000 at most`);
  if (c.type === "host" && c.mode !== "local" && c.mode !== "hosted") p.push(`${at}: host check needs mode local or hosted`);
  if (c.type === "part" && !(INSTALL_PARTS as readonly unknown[]).includes(c.id)) p.push(`${at}: part check needs id ${INSTALL_PARTS.join(", ")}`);
  if (c.type === "part" && c.inputs !== undefined) {
    const ins = c.inputs as unknown;
    const ok = !!ins && typeof ins === "object" && !Array.isArray(ins) && Object.keys(ins).length > 0
      && Object.entries(ins as Record<string, unknown>).every(([k, v]) => (PART_INPUTS as readonly string[]).includes(k) && typeof v === "string" && /^(need:)?[a-z][a-z0-9-]{0,31}$/.test(v));
    if (!ok) p.push(`${at}: part check takes inputs { ${PART_INPUTS.join(" | ")}: a word or "need:<id>" }, at least one`);
  }
  if (c.type === "mcp" && !/^[a-z0-9][a-z0-9_-]{0,31}$/.test(String(c.server ?? ""))) p.push(`${at}: mcp check needs a server name`);
  if (c.type === "mcp" && c.url !== undefined && !mcpUrlOk(c.url)) p.push(`${at}: mcp check takes url: the address the server is saved at (https, or http on 127.0.0.1)`);
  if (c.type === "alta-mcp" && (Object.keys(c).some(k => k !== "type" && k !== "chart" && k !== "space") || (c.chart !== undefined && !/^[a-z][a-z0-9-]{1,40}$/.test(String(c.chart))))) p.push(`${at}: alta-mcp check takes nothing, or the chart id when it is not the chart's own proof (and the space of the instance)`);
  // The space of the instance a check reads (RFC 0020 §5): the engine sets it on the steps of an instance of a space
  // other than default; a space id, never `machine` (a check with no space reads the machine scope, then default).
  if ((c.type === "chart" || c.type === "need" || c.type === "alta-mcp" || c.type === "flow-secret") && c.space !== undefined && (typeof c.space !== "string" || !/^[a-z][a-z0-9-]{1,31}$/.test(c.space) || c.space.includes("--") || c.space === "machine")) p.push(`${at}: a check's space is a space id`);
  // The project of a project instance a check reads (RFC 0029 §3): a project id, always with the instance's space.
  if ((c.type === "chart" || c.type === "need") && c.project !== undefined && (typeof c.project !== "string" || !/^[a-z][a-z0-9-]{1,31}$/.test(c.project) || c.project.includes("--") || c.space === undefined)) p.push(`${at}: a check's project is a project id of its space (with space)`);
  // A project instance (RFC 0029 §3, §4): the engine sets its space and project on the checks of its steps.
  if (c.type === "project" || c.type === "project-kit") {
    const allowed = c.type === "project" ? ["type", "space", "project"] : ["type", "kit", "space", "project"];
    const word = (x: unknown) => typeof x === "string" && /^[a-z][a-z0-9-]{1,31}$/.test(x) && !x.includes("--") && x !== "machine";
    if (Object.keys(c).some(k => !allowed.includes(k)) || (c.space !== undefined && !word(c.space)) || (c.project !== undefined && !word(c.project)) || (c.project !== undefined) !== (c.space !== undefined))
      p.push(`${at}: ${c.type} check takes ${c.type === "project" ? "nothing" : "kit"}, and the space and project of the instance (set by the engine), both or neither`);
    if (c.type === "project-kit" && !(KIT_IDS as readonly unknown[]).includes(c.kit)) p.push(`${at}: project-kit check needs kit ${KIT_IDS.join(", ")}`);
  }
  if (c.type === "flow" && !/^([a-z][a-z0-9-]{1,31}--)?[a-z][a-z0-9-]{1,40}$/.test(String(c.id ?? ""))) p.push(`${at}: flow check needs a flow id`);
  // An agent id, or its runtime name in a space other than default (`<space>--<id>`, 64 characters at most; RFC 0020 §5).
  if (c.type === "agent" && !/^[a-z][a-z0-9-]{0,63}$/.test(String(c.id ?? ""))) p.push(`${at}: agent check needs an agent id`);
  // server: the runtime name of an MCP server the agent's switches reach (30 characters at most; RFC 0020 §6).
  if (c.type === "agent" && (c as { server?: unknown }).server !== undefined && !/^[a-z][a-z0-9-]{0,29}$/.test(String((c as { server?: unknown }).server))) p.push(`${at}: agent check takes server: the runtime name of an MCP server, 30 characters at most`);
  if (c.type === "chart" && (!/^[a-z][a-z0-9-]{1,40}$/.test(String(c.id ?? "")) || (c.version !== undefined && !isRange(String(c.version))))) p.push(`${at}: chart check needs a chart id, and a version range when given`);
  // chart { id, value } or chart { id, need }: an answer of the install is in the release record (RFC 0003 §7).
  if (c.type === "chart" && ((c.value !== undefined && c.need !== undefined)
    || (c.value !== undefined && !/^[a-z][a-z0-9-]{0,31}$/.test(String(c.value))) || (c.need !== undefined && !/^[a-z][a-z0-9-]{0,31}$/.test(String(c.need)))
    || ((c.value !== undefined || c.need !== undefined) && c.version !== undefined))) p.push(`${at}: chart check takes value or need (an id of the chart), one of them, and no version with it`);
  // chart { id, undone }: a step of the chart's removal ran and ended well; the release being removed keeps it (alta-chart §15).
  if (c.type === "chart" && c.undone !== undefined && (!UNDO_STEP.test(String(c.undone)) || c.value !== undefined || c.need !== undefined || c.version !== undefined)) p.push(`${at}: chart check takes undone (the id of a step of the chart's removal, undo-…) alone, with no value, need or version`);
  // chart { …, adding }: set by the engine on the steps of a chart being added (alta-chart §14, "Before the agreement").
  if (c.type === "chart" && c.adding !== undefined && (c.adding !== true || c.undone !== undefined)) p.push(`${at}: chart check takes adding: true, never with undone`);
  if (c.type === "need" && (!/^[a-z][a-z0-9-]{0,31}$/.test(String(c.id ?? "")) || (c.chart !== undefined && !/^[a-z][a-z0-9-]{1,40}$/.test(String(c.chart))))) p.push(`${at}: need check needs the id of a need of the chart (and the chart id when it is not the chart's own proof)`);
  if (c.type === "runtime" && (!/^[a-z][a-z0-9-]{1,31}$/.test(String(c.id ?? "")) || (c.state !== undefined && c.state !== "installed" && c.state !== "alive" && c.state !== "linked"))) p.push(`${at}: runtime check needs a runtime id, and a state installed, alive or linked when given`);
  if (c.type === "flow-secret" && !/^[A-Z][A-Z0-9_]{1,63}$/.test(String(c.name ?? ""))) p.push(`${at}: flow-secret check needs the name of the secret, as the flow's service names it (SMTP_PASSWORD)`);
  if (c.type === "rerank" && !(RERANK_PROVIDERS as readonly unknown[]).includes(c.provider)) p.push(`${at}: rerank check needs provider ${RERANK_PROVIDERS.join(", ")}`);
  if (c.type === "embeddings" && !(EMBEDDINGS_PROVIDERS as readonly unknown[]).includes(c.provider)) p.push(`${at}: embeddings check needs provider ${EMBEDDINGS_PROVIDERS.join(", ")}`);
  if (c.type === "memory" && ((c.provider !== undefined && !(EMBEDDINGS_PROVIDERS as readonly unknown[]).includes(c.provider)) || (c.upkeep !== undefined && c.upkeep !== true))) p.push(`${at}: memory check takes provider (${EMBEDDINGS_PROVIDERS.join(", ")}) and upkeep: true, both optional`);
  if (c.type === "database" && (!(DATABASE_PROVIDERS as readonly unknown[]).includes(c.provider)
    || (c.feature !== undefined && !(DATABASE_FEATURES as readonly unknown[]).includes(c.feature))
    || (c.name !== undefined && !DATABASE_NAME.test(String(c.name))))) p.push(`${at}: database check needs provider ${DATABASE_PROVIDERS.join(", ")}, and when given a feature (${DATABASE_FEATURES.join(", ")}) and a database name`);
  if (c.type === "browser" && (typeof c.site !== "string" || !BROWSER_SITE.test(c.site) || Object.keys(c).some(k => k !== "type" && k !== "site"))) p.push(`${at}: browser check needs site: one host name, such as www.instagram.com`);
  if (c.type === "transcription" && c.local !== true) p.push(`${at}: transcription check needs local: true (the only form today)`);
  if (c.type === "alert" && c.provider !== undefined && !ALERT_PROVIDERS.includes(String(c.provider))) p.push(`${at}: an alert check's provider is one the guard can alert on (${ALERT_PROVIDERS.join(", ")}), or absent (any)`);
  if (c.type === "service" && (c.url === undefined) === (c.id === undefined)) p.push(`${at}: service check needs url or id, one of them`);
  if (c.type === "service" && c.id !== undefined && !/^[a-z][a-z0-9-]{1,31}$/.test(String(c.id))) p.push(`${at}: service check needs a service id`);
  if (c.type === "all") {
    const of = (c as { of?: unknown }).of;
    if (!Array.isArray(of) || of.length < 1 || of.length > 16) p.push(`${at}: all check needs of: 1 to 16 checks`);
    else of.forEach((k, i) => {
      const t = (k as Check | null)?.type;
      if (t === "all") p.push(`${at}: all check holds no all in of (of[${i}]): list its checks in the one list`);
      else if (RENDERER_CHECKS.has(String(t))) p.push(`${at}: all check holds checks the server reads, not ${String(t)} (of[${i}])`);
      else p.push(...checkProblems(`${at}.of[${i}]`, k as Check));
    });
  }
  if (c.type === "automation" && c.ranWithinHours !== undefined && !(typeof c.ranWithinHours === "number" && c.ranWithinHours > 0 && c.ranWithinHours <= 24 * 366)) p.push(`${at}: automation check takes ranWithinHours (hours, more than 0)`);
  return p;
}
