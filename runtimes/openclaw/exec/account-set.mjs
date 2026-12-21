// Steps account.add { provider }, account.order { provider, order }, account.remove { provider, account } (verb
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
//   account.remove   openclaw gateway stop --force, openclaw models auth logout <profile id> --yes, openclaw gateway start
//
// Capability `setup`, plan card, agreement. Undo: none (an account removed is signed in again with account.add).

import { accounts, AUTH_AGENT, forget as forgetAccounts, isRoute, RUNTIME_PROVIDER } from "../lib/accounts.mjs";
import { forget as forgetModels } from "../checks/model.mjs";
import { oc, say, shown, why } from "../lib/oc.mjs";
import { openInTerminal, programPath } from "../../../server/exec/terminal.mjs";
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

const notInstalled = probe => (probe?.installed ? {} : { blocked: say(`${name.en} is not installed on this machine.`, `${name.fr} n'est pas installé sur cette machine.`) });

const impl = {
  validate(a, step) {
    const p = [];
    const keys = { "account.add": ["provider"], "account.order": ["provider", "order"], "account.remove": ["provider", "account"] }[step];
    if (!keys) return [`${String(step)}: account.add, account.order or account.remove`];
    for (const k of Object.keys(a ?? {})) if (!keys.includes(k)) p.push(`unknown argument ${k}`);
    if (!PROVIDERS.includes(a?.provider)) p.push(`provider: one of ${PROVIDERS.join(", ")}`);
    if (step === "account.order") {
      const ids = typeof a?.order === "string" ? a.order.split(",") : [];
      if (!ids.length || ids.some(x => !PROFILE.test(x)) || new Set(ids).size !== ids.length) p.push("order: the accounts' ids, each once, separated by commas");
    }
    if (step === "account.remove") {
      if (typeof a?.account !== "string" || !PROFILE.test(a.account)) p.push("account: an account's id");
      else if (isRoute(a.account)) p.push("account: a sign-in of another program (Claude Code, Codex) is signed out in that program itself");
    }
    return p;
  },
  probe() { return { installed: !!programPath("openclaw") }; },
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
        command: shown(orderArgs(a.provider, ids)), writes: [`${name.en}'s order of the ${label} accounts`], reversible: true, ...notInstalled(probe),
      };
    }
    if (step === "account.remove") {
      return {
        summary: `Run ${shown(removeArgs(a.account))}, with the Gateway stopped then started again`,
        title: say(`Remove a ${label} account`, `Retirer un compte ${label}`),
        body: say(`${name.en} signs this account out and forgets it. The other ${label} accounts stay; the agents go on with them.`, `${name.fr} déconnecte ce compte et l'oublie. Les autres comptes ${label} restent ; les agents continuent avec eux.`),
        command: shown(removeArgs(a.account)), writes: [`${name.en}'s sign-in of this account`], reversible: false, ...notInstalled(probe),
      };
    }
    const args = addArgs(a.provider, `${RUNTIME_PROVIDER[a.provider]}:account-n`);
    const first = FIRST[a.provider];
    return {
      summary: `Open a Terminal window that runs ${shown(args)}`,
      title: say(`Add another ${label} account`, `Ajouter un autre compte ${label}`),
      body: say(
        `A Terminal window opens: the new account is signed in there, in ${name.en}'s own prompt. It is added after the others: the agents use it when the ones before are at their limit. ${name.en}'s Gateway stops for a moment and starts again.`,
        `Une fenêtre Terminal s'ouvre : le nouveau compte s'y connecte, dans l'invite de ${name.fr}. Il est ajouté après les autres : les agents s'en servent quand ceux d'avant sont à leur limite. La Gateway de ${name.fr} s'arrête un instant et repart.`),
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
    if (step === "account.remove") return offline(removeArgs(a.account), "OpenClaw did not remove the account");
    const rp = RUNTIME_PROVIDER[a.provider];
    const have = ((await accounts()).accounts[a.provider] ?? []).map(x => x.id);
    const args = addArgs(a.provider, `${rp}:${nextName(have, rp)}`);
    const first = FIRST[a.provider];
    const firstPath = first ? programPath(first.name) : null;
    if (first && !firstPath) return done({ ok: false, error: `${first.name} is not installed on this machine: its setup-token gives the token of the new account` });
    const banner = first
      ? `Alta: add another ${LABEL[a.provider]} account to ${name.en}. Claude Code signs the new account in and prints a token: this window then asks for it.`
      : `Alta: add another ${LABEL[a.provider]} account to ${name.en}. This window can be closed when it is done.`;
    const secret = SECRET[a.provider];
    const r = await openInTerminal({ name: "openclaw", args, before: [STOP], after: [["gateway", "start"]], ...(first ? { first: { path: firstPath, args: first.args } } : {}), ...(secret ? { secret } : {}), banner, log });
    return done(r);
  },
};

/** One executor per step, each the same file. */
const make = step => ({ id: step, validate: a => impl.validate(a, step), probe: impl.probe, plan: (a, probe) => impl.plan(a, probe, step), run: (a, ctx) => impl.run(a, ctx, step) });
export const accountAdd = make("account.add"), accountOrder = make("account.order"), accountRemove = make("account.remove");
