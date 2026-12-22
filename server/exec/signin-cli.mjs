// Executors signin.cli { tool, flow?, hosts?, token? } and llm.signin { mind } (the same run, for packs written
// before signin.cli): the player signs in with a tool's own command line, from the browser they are looking at.
// The tool, its program, its arguments and the widest list of hosts come from the closed table of the core
// (core/runs/signin.ts); a step only picks a tool, a flow and some of its hosts.
//
//   link-code     the program runs on the server with its browser variable set to a program that opens nothing; the
//                 first link it prints that passes the check (https, a host the step allows, a path of the tool) is
//                 shown in the page, nothing else of its output; the page sends the code the provider shows
//                 (POST /api/runs/input, engine `input`: a secret, never logged) and it goes to the program's
//                 standard input, one line. A code it does not take (its own words, still waiting) asks again; a code
//                 refused (it ends) fails with a reason; "Try again" starts a new link.
//   page-code     the same, with the provider's page known before the run (the table's `page`): it is shown at once,
//                 and the program asks the code it gave (rmapi).
//   device-code   the same, with the short code the program prints shown beside the link; nothing to paste.
//   email-link    the same, with no code: the player confirms in their own browser or e-mail.
//   secret        the token typed in the card goes to the program's standard input (AGENTS.md §2).
//   tool-browser  a Terminal window on the player's Mac runs the program (./terminal.mjs): its own browser flow.
//                 Also offered as the other way (`ways: ["page", "terminal"]`) of a link flow, on a Mac with a screen.
//
// The run ends when the program does: exit 0 is "signed in", then the step's proof (check `signin { tool }`) turns
// it green. Cancel kills the program; it is killed too when the provider's link expires (the tool's `minutes`).
// Capability `setup`, a plan card and the player's agreement, a constant argv, never a shell.

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { childEnv } from "../lib/bins.mjs";
import { onEnded, stopChild } from "../lib/child.mjs";
import signin from "../checks/signin.mjs";
import { cleanLine, runProgram } from "./proc.mjs";
import { openInTerminal, shown } from "./terminal.mjs";
import { freshConfig, signinProgram } from "../lib/signin-program.mjs";

const CORE = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "core");
const S = await import(pathToFileURL(join(CORE, "runs", "signin.ts")).href);

/** A program that opens nothing: what the tool's browser variable names, so no browser opens on the server's machine. */
const NOOP = ["/usr/bin/true", "/bin/true"].find(p => existsSync(p)) ?? "true";
const MAX_TEXT = 64 * 1024;

const terminalHere = env => env?.host?.mode !== "hosted" && ["terminal", "gui"].every(n => (env?.host?.has ?? []).includes(n));
const t2 = (en, fr) => ({ en, fr });

/** The tool, flow, way and hosts of a run, from either executor's arguments. */
export function resolve(id, a = {}) {
  const toolId = id === "llm.signin" ? a.mind : a.tool;
  const tool = S.signinTool(toolId);
  const flow = id === "llm.signin" ? S.defaultFlow(toolId) : (a.flow ?? S.defaultFlow(toolId));
  const way = tool?.ways[flow];
  const declared = S.splitHosts(a.hosts);
  const hosts = declared.length ? declared.filter(h => way?.hosts?.includes(h)) : [...(way?.hosts ?? [])];
  return { tool, flow, way, hosts };
}

/** The card's words for each flow, with the tool's names. */
function words(flow, t) {
  const L = t.label, P = t.product;
  return {
    "link-code": t2(
      `${P} gives a sign-in link. The link shows here and opens in the browser; after the sign-in with the owner's own account, the page gives a code that is pasted here. The code goes from this page to the owner's own server, then straight to ${P}: never saved, never logged.`,
      `${P} donne un lien de connexion. Le lien s'affiche ici et s'ouvre dans le navigateur ; après la connexion avec le compte du propriétaire, la page donne un code qui se colle ici. Le code va de cette page au serveur du propriétaire, puis directement à ${P} : jamais gardé, jamais écrit dans un journal.`),
    "page-code": t2(
      `The page of ${L.en} opens in the browser; after the sign-in with the owner's own account, it shows a one-time code that is pasted here. The code goes from this page to the owner's own server, then straight to ${P}: never saved, never logged.`,
      `La page de ${L.fr} s'ouvre dans le navigateur ; après la connexion avec le compte du propriétaire, elle donne un code à usage unique qui se colle ici. Le code va de cette page au serveur du propriétaire, puis directement à ${P} : jamais gardé, jamais écrit dans un journal.`),
    "device-code": t2(
      `${P} gives a sign-in link and a short code. Both show here: the link opens in the browser, where the sign-in to ${L.en} asks for the code. ${P} sees it by itself.`,
      `${P} donne un lien de connexion et un code court. Les deux s'affichent ici : le lien s'ouvre dans le navigateur, où la connexion à ${L.fr} demande le code. ${P} le voit tout seul.`),
    "email-link": t2(
      `${P} sends an e-mail. Its link opens in the browser to confirm: ${P} sees it by itself.`,
      `${P} envoie un e-mail. Son lien s'ouvre dans le navigateur pour confirmer : ${P} le voit tout seul.`),
    secret: t2(
      `The token is typed in the card. It goes from this page to the owner's own server, then straight to ${P} on its standard input: never saved, never logged, erased once used.`,
      `Le jeton se tape dans la carte. Il va de cette page au serveur du propriétaire, puis directement à ${P} par son entrée standard : jamais gardé, jamais écrit dans un journal, effacé une fois utilisé.`),
    "tool-browser": t2(
      `A Terminal window opens and runs ${P}'s own sign-in, which opens the browser on this Mac. Nothing typed there passes through Alta.`,
      `Une fenêtre Terminal s'ouvre et lance la connexion de ${P}, qui ouvre le navigateur sur ce Mac. Rien de ce qui s'y tape ne passe par Alta.`),
  }[flow];
}

const make = id => ({
  id,
  validate(a) {
    if (id === "llm.signin") return ["claude", "codex"].includes(a?.mind) && Object.keys(a).length === 1 ? [] : ["mind must be claude or codex"];
    return S.signinArgsProblems(a ?? {});
  },
  probe(a) {
    const { tool } = resolve(id, a);
    const path = tool ? signinProgram(tool) : null;
    // A tool pkg.install knows gets the card's "Install it first"; another one is said blocked by the card itself.
    return { installed: !!path || !tool?.pkg, absent: !path };
  },
  plan(a, probe, env) {
    const { tool: t, flow, way, hosts } = resolve(id, a);
    const term = terminalHere(env) && !!t.ways["tool-browser"];
    const own = flow === "tool-browser";
    const command = shown(t.program, way.argv);
    /** @type {import("./proc.mjs").PlanCard} */
    const card = {
      summary: own ? `Open a Terminal window that runs ${command}` : `Run ${command} and show its sign-in in the page`,
      title: t2(`Sign in to ${t.label.en}`, `Connexion à ${t.label.fr}`),
      body: words(flow, t),
      command,
      writes: [`the sign-in of ${t.product} on this machine, kept by ${t.product} itself`],
      reversible: true,
      items: [
        own
          ? { name: t2("A Terminal window", "Une fenêtre Terminal"), what: t2(`runs ${command}`, `lance ${command}`) }
          : flow === "secret"
            ? { name: t.ways[flow]?.secret === "password" ? t2("The password", "Le mot de passe") : t2("The token", "Le jeton"), what: t2(`goes to ${t.program} only, then is erased`, `va seulement à ${t.program}, puis est effacé`) }
            : { name: t2("The browser", "Le navigateur"), what: S.LINK_FLOWS.includes(flow) ? t2(`a link to ${hosts[0] ?? "the provider"}`, `un lien vers ${hosts[0] ?? "le fournisseur"}`) : t2("nothing to open", "rien à ouvrir") },
        { name: t2(`The ${t.label.en} sign-in`, `La connexion ${t.label.fr}`), what: t2(`kept by ${t.product} itself`, `gardée par ${t.product} lui-même`) },
      ],
      duration: t2("about 1 min", "environ 1 min"),
      ways: own ? ["terminal"] : term ? ["page", "terminal"] : ["page"],
      signin: { tool: t.id, flow, label: t.label, product: t.product, hosts, ...(t.ways[flow]?.secret ? { secret: t.ways[flow].secret } : {}) },
      ...(term && !own ? { terminalCommand: shown(t.program, t.ways["tool-browser"].argv) } : {}),
      ...(flow === "secret" ? { secret: { input: "token", via: "stdin" } } : {}),
    };
    if (probe?.absent) card.blocked = t2(`${t.product} is not installed on this machine (the ${t.program} command was not found). Needs it installed first.`, `${t.product} n'est pas installé sur cette machine (la commande ${t.program} est introuvable). Demande d'abord son installation.`);
    else if (own && !terminalHere(env)) card.blocked = t2("This sign-in opens a Terminal window and a browser on the machine that runs Alta, and there is none here.", "Cette connexion ouvre une fenêtre Terminal et un navigateur sur la machine qui fait tourner Alta, et il n'y en a pas ici.");
    return card;
  },
  async run(a, ctx) {
    const { tool: t, flow, way, hosts } = resolve(id, a);
    const path = signinProgram(t);
    if (!path) return { ok: false, error: `Error: ${t.product} is not installed on this machine` };
    if (ctx.way === "terminal" || flow === "tool-browser") {
      if (!terminalHere(ctx.env)) return { ok: false, error: "Error: there is no Terminal window on this machine: the sign-in happens in the page" };
      // Another account for a tool that would go on with the one there: it signs out of that one first.
      if (t.replace?.leave && (await signin({ tool: t.id })).status === "pass") {
        const out = await runProgram(path, [...t.replace.leave], { timeoutMs: 60_000, signal: ctx.signal, lines: "both" });
        if (out.code !== 0) return { ok: false, error: `Error: ${t.product} did not sign out of the account it has (${out.stderrTail.at(-1) ?? `exit ${out.code}`})` };
        ctx.log?.(`${t.program} signed out of the account it had`);
      }
      const r = await openInTerminal({ name: t.program, path, args: t.ways["tool-browser"].argv, banner: `Alta: sign in to ${t.label.en}. This window can be closed when it is done.`, log: ctx.log });
      return { ...r, way: "terminal" };
    }
    if (flow === "secret") return withToken(t, way, path, ctx);
    const next = freshConfig(t);
    const r = await linkSession({ t, flow, way, hosts, path, ctx, env: next?.env });
    return next ? next.end(r) : r;
  },
});

/** The `secret` flow: the token typed in the card, on the program's standard input, then zeroed. */
async function withToken(t, way, path, ctx) {
  const tok = typeof ctx.secret === "function" ? ctx.secret("token") : null;
  if (!tok) return { ok: false, error: "Error: the token goes in the card first" };
  try {
    ctx.log?.(`${t.program} reads the token on its standard input`);
    const r = await runProgram(path, [...way.argv], { stdin: Buffer.concat([tok, Buffer.from("\n")]), timeoutMs: way.minutes * 60_000, signal: ctx.signal, lines: "both" });
    if (r.code === 0) return { ok: true, signedIn: true };
    if (r.aborted) return { ok: false, error: "cancelled" };
    return { ok: false, error: `Error: ${t.product} refused the token (${r.stderrTail.at(-1) ?? `exit ${r.code}`})` };
  } finally {
    tok.fill(0);
  }
}

/**
 * A link flow: the program runs here, the page shows its link (and its device code), and hands it the code typed in
 * the page. Resolves when the program ends; never rejects.
 */
function linkSession({ t, flow, way, hosts, path, ctx, env: more = {} }) {
  const { log, signal } = ctx;
  return new Promise(resolve => {
    const env = Object.fromEntries((way.noBrowser ?? []).map(k => [k, NOOP]));
    let child;
    try { child = spawn(path, [...way.argv], { env: childEnv({ ...env, ...more }), stdio: ["pipe", "pipe", "pipe"] }); }
    catch { resolve({ ok: false, error: `Error: ${t.product} did not start` }); return; }
    // page-code: the page is the table's, checked like a printed link; the code is asked from the start.
    const page = flow === "page-code" ? S.findLink(way.page ?? "", hosts, way.paths ?? []) : null;
    let text = "", url = page, code = null, phase = page ? "code" : "starting", problem = null, said = null, settled = false, timedOut = false, offHost = false, sent = 0;
    const errs = [];
    const push = () => ctx.live?.({
      flow, phase, label: t.label, product: t.product,
      ...(url ? { url, host: new URL(url).hostname } : {}), ...(code ? { code } : {}), ...(problem ? { problem } : {}),
    });
    push();
    const read = (chunk, isErr) => {
      const s = S.plainText(chunk.toString("utf8"));
      if (text.length < MAX_TEXT) text += s;
      if (!url) {
        url = S.findLink(text, hosts, way.paths ?? []);
        if (url) log?.("the sign-in link is ready");
        else if (/https:\/\//.test(text) && !offHost && (flow !== "link-code" || (way.prompt && text.includes(way.prompt)))) offHost = true;
      }
      if (flow === "device-code" && !code && way.code) code = S.findDeviceCode(text, way.code);
      for (const line of s.split(/\r?\n|\r/)) {
        const p = S.codeProblem(line, way.problems);
        if (p) { problem = p; phase = "code"; log?.(`the code was not taken (${p})`); continue; }
        // The program's own words, for a failure: never a line with a link, never one that may hold the code.
        if (isErr && line.trim() && !/https?:\/\//.test(line)) { const c = cleanLine(line); if (c) { errs.push(c); if (errs.length > 8) errs.shift(); } }
        if (/^\s*Couldn't log in:|^\s*Error[: ]/i.test(line)) said = cleanLine(line);
      }
      if (url && phase === "starting") phase = flow === "link-code" ? (way.prompt && text.includes(way.prompt) ? "code" : "link") : flow === "device-code" ? (code ? "device" : "starting") : "email";
      if (phase === "link" && way.prompt && text.includes(way.prompt)) phase = "code";
      if (flow === "device-code" && code && phase === "starting" && url) phase = "device";
      // A link to a host the step does not allow is never shown: the run stops and says why.
      if (offHost && !url) { log?.("the program gave a link to a host this step does not allow; it was not shown"); stopChild(child); }
      push();
    };
    child.stdout.on("data", c => read(c, false));
    child.stderr.on("data", c => read(c, true));
    child.stdin.on("error", () => {});
    ctx.onInput?.(async buf => {
      try {
        if (!S.CODE_FLOWS.includes(flow)) return { ok: false, error: "this sign-in asks no code" };
        if (phase !== "code" && phase !== "link") return { ok: false, error: "not waiting for a code yet" };
        const line = Buffer.concat([buf, Buffer.from("\n")]);
        await new Promise(r => child.stdin.write(line, () => r()));
        line.fill(0);
        sent++; phase = "checking"; problem = null;
        log?.("the code went to the program");
        push();
        return { ok: true };
      } finally { buf.fill(0); }
    });
    const timer = setTimeout(() => { timedOut = true; stopChild(child); }, way.minutes * 60_000);
    const onAbort = () => stopChild(child);
    signal?.addEventListener?.("abort", onAbort, { once: true });
    const end = exit => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener?.("abort", onAbort);
      ctx.onInput?.(null);
      ctx.live?.(null);
      if (exit === 0) { log?.(`${t.program} says the sign-in is done`); resolve({ ok: true, signedIn: true }); return; }
      if (signal?.aborted) { resolve({ ok: false, error: "cancelled" }); return; }
      const own = said ? ` (${said})` : errs.length ? ` (${errs.at(-1)})` : "";
      if (offHost) resolve({ ok: false, error: "Error: the sign-in program gave a link to a host this step does not allow, so it was not shown" });
      else if (timedOut) resolve({ ok: false, error: "Error: the sign-in link expired before the sign-in was done" });
      else if (sent) resolve({ ok: false, error: `Error: the sign-in code was refused, wrong or expired${own}` });
      else if (!url && S.LINK_FLOWS.includes(flow) && flow !== "email-link") resolve({ ok: false, error: `Error: the sign-in program gave no link Alta can show${own}` });
      else resolve({ ok: false, error: `Error: the sign-in program ended before the sign-in was done${own}` });
    };
    child.on("error", () => end(-1));
    onEnded(child, end);
  });
}

export default {
  ids: ["signin.cli", "llm.signin"],
  byId: { "signin.cli": make("signin.cli"), "llm.signin": make("llm.signin") },
};
