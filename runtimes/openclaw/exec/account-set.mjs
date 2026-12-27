// Steps account.add { provider, account? }, account.order { provider, order }, account.remove { provider, account } (verb
// `account.set`, RFC 0039 §4): the logins OpenClaw keeps for a mind, as its auth profiles. OpenClaw's own documented
// commands (docs/cli/models.md of OpenClaw 2026.12), constant argv, never a shell; a secret is typed only in OpenClaw's
// own prompt, in a Terminal window, never through Alta:
//
//   account.add      claude   claude setup-token (Claude Code prints a long-lived token of the account signed in in
//                             the browser), then openclaw models auth paste-token --provider anthropic
//                             --profile-id anthropic:<name> (it prompts for that token; `setup-token` of OpenClaw takes
//                             no --profile-id)
//                    codex    openclaw models auth login --provider openai --profile-id openai:<name>
//                    gemini   openclaw models auth paste-api-key --provider google --profile-id google:<name>
//                    in a Terminal window, the Gateway stopped first (`gateway stop --force`: no terminal of its own
//                    asks) and started again after, also when the window is closed or the command interrupted
//   every command with `--agent main`: with several agents OpenClaw asks which store; the main agent's is the shared
//   one every other agent reads through.
//   account.order    openclaw models auth order set --provider <p> <profile ids…>, the Gateway stopped before and
//                    started after (OpenClaw writes its auth store only offline; the Claude Code route is no profile
//                    and is left out of OpenClaw's order)
//                    with `account`: that login signed in again, under its own profile id (a sign-in that ended)
//   account.remove   openclaw gateway stop --force, openclaw models auth logout <profile id> --yes, openclaw gateway start
//                    a route through another program's own sign-in (Claude Code, Codex): that program signs out on the
//                    Mac (claude auth logout, codex logout); OpenClaw keeps no profile of it
//   the plan of removing an AI's last login says that the agents using that AI stop until another one is added.
//
// Capability `setup`, plan card, agreement. Undo: none (an account removed is signed in again with account.add).

import { accounts, AUTH_AGENT, forget as forgetAccounts, isRoute, RUNTIME_PROVIDER } from "../lib/accounts.mjs";
import { forget as forgetModels } from "../checks/model.mjs";
import { oc, say, shown, why } from "../lib/oc.mjs";
import { openInTerminal, programPath } from "../../../server/exec/terminal.mjs";
import { runProgram } from "../../../server/exec/proc.mjs";
import { manifest } from "../lib/manifest.mjs";

export const PROVIDERS = Object.keys(RUNTIME_PROVIDER);
const LABEL = { claude: "Claude", codex: "ChatGPT", gemini: "Gemini" };
const PROFILE = /^[a-z][a-z0-9-]{0,31}:[A-Za-z0-9@._+-]{1,80}$/;
const name = manifest.title;

/** The next free name of a provider's new profile: account-2, account-3, … */
export function nextName(ids, rp) {
  for (let n = 2; ; n++) if (!ids.includes(`${rp}:account-${n}`)) return `account-${n}`;
}
/** The argv that signs one more account of a provider in, with that profile id. */
export function addArgs(provider, profileId) {
  const rp = RUNTIME_PROVIDER[provider];
  const verb = provider === "claude" ? "paste-token" : provider === "gemini" ? "paste-api-key" : "login";
  return ["models", "auth", verb, "--provider", rp, "--profile-id", profileId, "--agent", AUTH_AGENT];
}
/** What the window asks before anything stops (hidden), then gives OpenClaw on its standard input. */
export const SECRET = {
  claude: "Paste the token Claude Code printed above (sk-ant-oat...), hidden, then press Enter. No token above: press Enter, nothing changes.",
  gemini: "Paste the Gemini API key here (it stays hidden), then press Enter.",
};

/** Claude: the token comes from Claude Code's own `setup-token`, run first in the same window. */
export const FIRST = { claude: { name: "claude", args: ["setup-token"] } };
export const orderArgs = (provider, order) => ["models", "auth", "order", "set", "--provider", RUNTIME_PROVIDER[provider], "--agent", AUTH_AGENT, ...order.filter(id => !isRoute(id))];
export const removeArgs = id => ["models", "auth", "logout", id, "--yes", "--agent", AUTH_AGENT];
export const STOP = ["gateway", "stop", "--force"];

/** The program a route signs out with: its own documented command (Claude Code 2.1 `claude auth logout`, Codex `codex logout`). */
export const ROUTE_LOGOUT = { "claude-cli": { name: "claude", args: ["auth", "logout"], who: "Claude Code" }, codex: { name: "codex", args: ["logout"], who: "Codex" }, "codex-cli": { name: "codex", args: ["logout"], who: "Codex" } };
const routeOf = id => ROUTE_LOGOUT[String(id).split(":route-")[1] ?? ""];

const notInstalled = probe => (probe?.installed ? {} : { blocked: say(`${name.en} is not installed on this machine.`, `${name.fr} n'est pas installé sur cette machine.`) });

const impl = {
  validate(a, step) {
    const p = [];
    const keys = { "account.add": ["provider", "account"], "account.order": ["provider", "order"], "account.remove": ["provider", "account"] }[step];
    if (!keys) return [`${String(step)}: account.add, account.order or account.remove`];
    for (const k of Object.keys(a ?? {})) if (!keys.includes(k)) p.push(`unknown argument ${k}`);
    if (!PROVIDERS.includes(a?.provider)) p.push(`provider: one of ${PROVIDERS.join(", ")}`);
    if (step === "account.order") {
      const ids = typeof a?.order === "string" ? a.order.split(",") : [];
      if (!ids.length || ids.some(x => !PROFILE.test(x)) || new Set(ids).size !== ids.length) p.push("order: the accounts' ids, each once, separated by commas");
    }
    if (step === "account.remove" || (step === "account.add" && a?.account !== undefined)) {
      const rp = RUNTIME_PROVIDER[a?.provider];
      if (typeof a?.account !== "string" || !PROFILE.test(a.account) || (rp && !a.account.startsWith(`${rp}:`))) p.push("account: an account's id, of that provider");
      else if (isRoute(a.account) && (step === "account.add" || !routeOf(a.account))) p.push("account: a sign-in of another program is signed in again by that program's own sign-in");
    }
    return p;
  },
  async probe(a, _env, step) {
    const installed = !!programPath("openclaw");
    // Removing: is it the AI's last login (the agents that use it then stop)? Adding: is it the first one?
    if (step === "account.order" || !installed) return { installed };
    const have = ((await accounts()).accounts[a.provider] ?? []).map(x => x.id);
    if (step === "account.add") return { installed, first: have.length === 0 };
    return { installed, last: have.length <= 1 || have.every(id => id === a.account) };
  },
  plan(a, probe, step) {
    const label = LABEL[a.provider];
    if (step === "account.order") {
      const ids = a.order.split(",");
      return {
        summary: `Run ${shown(orderArgs(a.provider, ids))}, with the Gateway stopped then started again`,
        title: say(`Change the order of the ${label} accounts`, `Changer l'ordre des comptes ${label}`),
        body: say(
          `The agents use the first ${label} account; at its limit, the next one takes over the same task. ${name.en}'s Gateway stops for a moment and starts again.`,
          `Les agents utilisent le premier compte ${label} ; à sa limite, le suivant reprend la même tâche. La Gateway de ${name.fr} s'arrête un instant et repart.`),
        lead: say(`The agents use the first ${label} account; at its limit, the next one takes over the same task.`, `Les agents utilisent le premier compte ${label} ; à sa limite, le suivant reprend la même tâche.`),
        notice: say(`${name.en}'s Gateway stops for a moment and starts again.`, `La Gateway de ${name.fr} s'arrête un instant et repart.`),
        command: shown(orderArgs(a.provider, ids)), writes: [`${name.en}'s order of the ${label} accounts`], reversible: true, ...notInstalled(probe),
      };
    }
    if (step === "account.remove") {
      const route = isRoute(a.account) ? routeOf(a.account) : null;
      const command = route ? [route.name, ...route.args].join(" ") : shown(removeArgs(a.account));
      const what = route
        ? say(`${route.who} signs out on this Mac: the agents stop using this ${label} account, and ${route.who} itself asks for a sign-in again.`, `${route.who} se déconnecte sur ce Mac : les agents n'utilisent plus ce compte ${label}, et ${route.who} lui-même redemande une connexion.`)
        : say(`${name.en} signs this account out and forgets it.`, `${name.fr} déconnecte ce compte et l'oublie.`);
      const after = probe?.last
        ? say(`It is the last ${label} account: the agents that use ${label} stop until another ${label} account is added.`, `C'est le dernier compte ${label} : les agents qui utilisent ${label} s'arrêtent jusqu'à l'ajout d'un autre compte ${label}.`)
        : say(`The other ${label} accounts stay; the agents go on with them.`, `Les autres comptes ${label} restent ; les agents continuent avec eux.`);
      return {
        summary: route ? `Run ${command}` : `Run ${command}, with the Gateway stopped then started again`,
        title: probe?.last ? say(`Remove the last ${label} account`, `Retirer le dernier compte ${label}`) : say(`Remove a ${label} account`, `Retirer un compte ${label}`),
        body: say(`${what.en} ${after.en}`, `${what.fr} ${after.fr}`),
        // Said on the card itself, above the action, never only under "Details": what it does, and what stops with it.
        lead: say(`${what.en} ${after.en}`, `${what.fr} ${after.fr}`),
        command, writes: [route ? `${route.who}'s sign-in on this Mac` : `${name.en}'s sign-in of this account`], reversible: false, ...notInstalled(probe),
      };
    }
    const args = addArgs(a.provider, a.account ?? `${RUNTIME_PROVIDER[a.provider]}:account-n`);
    const first = FIRST[a.provider];
    if (a.account) return {
      summary: `Open a Terminal window that runs ${shown(args)}`,
      title: say(`Reconnect a ${label} account`, `Reconnecter un compte ${label}`),
      body: say(
        `A Terminal window opens: the account is signed in again there, in ${name.en}'s own prompt, and keeps its place in the order. ${name.en}'s Gateway stops for a moment and starts again.`,
        `Une fenêtre Terminal s'ouvre : le compte s'y reconnecte, dans l'invite de ${name.fr}, et garde sa place dans l'ordre. La Gateway de ${name.fr} s'arrête un instant et repart.`),
      lead: say(`A Terminal window opens to sign this ${label} account in again; it keeps its place in the order.`, `Une fenêtre Terminal s'ouvre pour reconnecter ce compte ${label} ; il garde sa place dans l'ordre.`),
      notice: say(`${name.en}'s Gateway stops for a moment while the account is saved, then starts again.`, `La Gateway de ${name.fr} s'arrête un instant pendant l'enregistrement du compte, puis repart.`),
      command: [...(first ? [`${first.name} ${first.args.join(" ")}`] : []), shown(args)].join(", then "), writes: [`${name.en}'s sign-in of this ${label} account`], reversible: true, ...notInstalled(probe),
    };
    const notice = say(`${name.en}'s Gateway stops for a moment while the account is saved, then starts again.`, `La Gateway de ${name.fr} s'arrête un instant pendant l'enregistrement du compte, puis repart.`);
    // The first account of an AI: the agents start using it; never "another" when there is none.
    if (probe?.first) return {
      summary: `Open a Terminal window that runs ${shown(args)}`,
      title: say(`Add a ${label} account`, `Ajouter un compte ${label}`),
      body: say(
        `A Terminal window opens: the account is signed in there, in ${name.en}'s own prompt. The agents that use ${label} then work with it. ${name.en}'s Gateway stops for a moment and starts again.`,
        `Une fenêtre Terminal s'ouvre : le compte s'y connecte, dans l'invite de ${name.fr}. Les agents qui utilisent ${label} travaillent ensuite avec lui. La Gateway de ${name.fr} s'arrête un instant et repart.`),
      lead: say(`A Terminal window opens to sign a ${label} account in; the agents that use ${label} then work with it.`, `Une fenêtre Terminal s'ouvre pour connecter un compte ${label} ; les agents qui utilisent ${label} travaillent ensuite avec lui.`),
      notice,
      command: [...(first ? [`${first.name} ${first.args.join(" ")}`] : []), shown(args)].join(", then "), writes: [`${name.en}'s sign-in of a ${label} account`], reversible: true, ...notInstalled(probe),
    };
    return {
      summary: `Open a Terminal window that runs ${shown(args)}`,
      title: say(`Add another ${label} account`, `Ajouter un autre compte ${label}`),
      body: say(
        `A Terminal window opens: the new account is signed in there, in ${name.en}'s own prompt. It is added after the others: the agents use it when the ones before are at their limit. ${name.en}'s Gateway stops for a moment and starts again.`,
        `Une fenêtre Terminal s'ouvre : le nouveau compte s'y connecte, dans l'invite de ${name.fr}. Il est ajouté après les autres : les agents s'en servent quand ceux d'avant sont à leur limite. La Gateway de ${name.fr} s'arrête un instant et repart.`),
      lead: say(`A Terminal window opens to sign another ${label} account in; the agents use it when the ones before are at their limit.`, `Une fenêtre Terminal s'ouvre pour connecter un autre compte ${label} ; les agents s'en servent quand ceux d'avant sont à leur limite.`),
      notice,
      command: [...(first ? [`${first.name} ${first.args.join(" ")}`] : []), shown(args)].join(", then "), writes: [`${name.en}'s sign-in of one more ${label} account`], reversible: true, ...notInstalled(probe),
    };
  },
  /** @param {any} a @param {any} ctx @param {string} step */
  async run(a, { log, signal } = {}, step) {
    const done = r => { forgetAccounts(); forgetModels(); return r; };
    // OpenClaw writes its auth store only while its Gateway is stopped: stopped before, started again after.
    const offline = async (args, fail) => {
      const stop = await oc(STOP, { signal, timeout: 90000 });
      log?.(`${shown(STOP)}: ${stop.ok ? "done" : `exit ${stop.code}`}`);
      const r = await oc(args, { signal, timeout: 60000 });
      log?.(`${shown(args)}: ${r.ok ? "done" : `exit ${r.code}`}`);
      const start = await oc(["gateway", "start"], { timeout: 90000 });
      log?.(`openclaw gateway start: ${start.ok ? "done" : `exit ${start.code}`}`);
      // A start that says it failed may still have left the Gateway running: its status decides, and a Gateway that
      // does not answer fails the run, whatever the command did, since the agents stop with it.
      const up = start.ok || (await oc(["gateway", "status", "--require-rpc"], { timeout: 60000 })).ok;
      if (!start.ok) log?.(`openclaw gateway status: ${up ? "running" : "not running"}`);
      if (!up) return done({ ok: false, error: `${name.en}'s Gateway did not start again: \`openclaw gateway start\` starts it` });
      return done(r.ok ? { ok: true } : { ok: false, error: why(r, fail) });
    };
    if (step === "account.order") {
      const args = orderArgs(a.provider, a.order.split(","));
      if (args.length <= 8) return done({ ok: true });
      return offline(args, "OpenClaw did not take the order");
    }
    if (step === "account.remove") {
      const route = isRoute(a.account) ? routeOf(a.account) : null;
      if (!route) return offline(removeArgs(a.account), "OpenClaw did not remove the account");
      const path = programPath(route.name);
      if (!path) return done({ ok: false, error: `${route.name} is not installed on this machine` });
      const r = await runProgram(path, route.args, { noStdin: true, timeoutMs: 60000, signal });
      log?.(`${[route.name, ...route.args].join(" ")}: ${r.code === 0 ? "done" : `exit ${r.code}`}`);
      return done(r.code === 0 ? { ok: true } : { ok: false, error: `${route.who} did not sign out${r.stderrTail?.length ? `: ${r.stderrTail.at(-1)}` : ""}` });
    }
    const rp = RUNTIME_PROVIDER[a.provider];
    const have = ((await accounts()).accounts[a.provider] ?? []).map(x => x.id);
    const args = addArgs(a.provider, a.account ?? `${rp}:${nextName(have, rp)}`);
    const first = FIRST[a.provider];
    const firstPath = first ? programPath(first.name) : null;
    if (first && !firstPath) return done({ ok: false, error: `${first.name} is not installed on this machine: its setup-token gives the token of the new account` });
    const banner = first
      ? `Alta: ${a.account ? "reconnect a" : "add another"} ${LABEL[a.provider]} account ${a.account ? "of" : "to"} ${name.en}. Claude Code signs the account in and prints a token: this window then asks for it.`
      : `Alta: ${a.account ? "reconnect a" : "add another"} ${LABEL[a.provider]} account ${a.account ? "of" : "to"} ${name.en}. This window can be closed when it is done.`;
    const secret = SECRET[a.provider];
    const r = await openInTerminal({ name: "openclaw", args, before: [STOP], after: [["gateway", "start"]], ...(first ? { first: { path: firstPath, args: first.args } } : {}), ...(secret ? { secret } : {}), banner, log });
    return done(r);
  },
};

/** One executor per step, each the same file. */
const make = step => ({ id: step, validate: a => impl.validate(a, step), probe: (a, env) => impl.probe(a, env, step), plan: (a, probe) => impl.plan(a, probe, step), run: (a, ctx) => impl.run(a, ctx, step) });
export const accountAdd = make("account.add"), accountOrder = make("account.order"), accountRemove = make("account.remove");
