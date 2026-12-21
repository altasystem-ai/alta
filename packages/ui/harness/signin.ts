// The sign-in in the harness: still states drawn from fixed stores (one per kind and per waiting state), and a live
// sign-in played by the fake client (`?c=signin-live&scenario=signin-link`). Nothing here talks to a server.
import type { SigninLive } from "../../../core/runs/card";
import { REF_HOSTS } from "../../../core/platform/platform";
import { createSigninStore, signinDerive, signinMachine, type RunS, type RunView, type SigninFlow, type SigninS } from "../../ui-core/src/index";
import { createFakeClient, signinCard } from "../../ui-core/src/testing/fake-client";
import type { Params } from "./fixtures";
import { h } from "./dom";
import { fixed } from "./samples";

const L = (en: string, fr: string) => ({ en, fr });
const LIVE: Record<string, Partial<SigninLive>> = {
  "link-code": { url: "https://claude.ai/oauth/authorize?code=true&client_id=demo&state=demo", host: "claude.ai", product: "Claude Code" },
  "device-code": { url: "https://auth.openai.com/codex/device", host: "auth.openai.com", code: "K7QM-4XPD", product: "Codex" },
  "email-link": { url: "https://signin.example.com/check-your-email", host: "signin.example.com", product: "Alta Practice" },
};

interface Still { tool: string; flow: SigninFlow; run: RunS["state"]; phase?: SigninLive["phase"] | "none"; extra?: Partial<SigninS>; kinds?: SigninFlow[]; local?: boolean; installing?: boolean }

/** A sign-in drawn still: the run in a state, the live panel in a phase, the sign-in's own fields. */
export function signinStill(o: Still): HTMLElement {
  const card = signinCard(o.tool, o.flow);
  const view: RunView | undefined = ["running", "waiting", "stopping", "proving", "done", "failed", "cancelled"].includes(o.run)
    ? { id: "run-1", executor: "signin.cli", state: o.run === "proving" || o.run === "done" ? "ok" : o.run === "failed" ? "failed" : o.run === "cancelled" ? "cancelled" : "running",
        ...(o.phase && o.phase !== "none" ? { live: { flow: o.flow, phase: o.phase, label: card.signin!.label, ...LIVE[o.flow] } } : {}) }
    : undefined;
  const run: RunS = {
    state: o.run, target: { executor: "signin.cli", args: { tool: o.tool, flow: o.flow } }, active: o.installing ? "install" : "main",
    plan: o.run === "idle" || o.run === "planning" ? undefined
      // "Install it first" agreed: the missing program's own plan.
      : o.installing ? { planId: "plan-2", executor: "pkg.install", card: { title: L("Install Codex", "Installer Codex"), lead: L("Codex, the program that signs in to ChatGPT.", "Codex, le programme qui se connecte à ChatGPT."), items: [{ name: L("Codex", "Codex") }] } as never }
      : { planId: "plan-1", executor: "signin.cli", card: o.run === "missing" ? { ...card, missing: { executor: "pkg.install", args: { pkg: "codex" }, text: L("Codex is not installed yet.", "Codex n'est pas encore installé.") } } : card },
    run: view, proof: o.run === "done" ? "pass" : o.run === "proving" ? "checking" : "unread", proofTries: 0, proofMode: "machine",
  };
  const host = o.local === false ? REF_HOSTS["hosted-free"] : REF_HOSTS.local;
  let s = signinMachine.initial({ tool: o.tool, flow: o.flow, run, host, kinds: o.kinds });
  s = signinMachine.reduce(s, { type: "run", s: run }).s;
  s = { ...s, ...o.extra };
  s = { ...s, ...signinDerive(s) };
  const e = h("alta-signin", { tool: o.tool }) as HTMLElement & { stores?: unknown; host?: unknown };
  e.host = host;
  e.stores = { signin: fixed(s), run: fixed(run), stop() {} };
  return e;
}

const TIMER = { startedAt: 0, now: 3 * 60_000 };

/** The cells of the kitchen's sign-in section. */
export function signinCells(p: Params) {
  void p;
  return [
    { label: "ready · link and code", make: () => signinStill({ tool: "claude", flow: "link-code", run: "planned" }) },
    { label: "waiting · link", make: () => signinStill({ tool: "claude", flow: "link-code", run: "running", phase: "link", extra: TIMER }) },
    { label: "wrong code", make: () => signinStill({ tool: "claude", flow: "link-code", run: "running", phase: "code", extra: { ...TIMER, problem: "refused" } }) },
    { label: "waiting · device", make: () => signinStill({ tool: "codex", flow: "device-code", run: "running", phase: "device", extra: TIMER }) },
    { label: "waiting · email", make: () => signinStill({ tool: "practice", flow: "email-link", run: "running", phase: "email", kinds: ["email-link"], extra: TIMER }) },
    { label: "ready · key", make: () => signinStill({ tool: "codex", flow: "secret", run: "planned" }) },
    { label: "waiting · terminal", make: () => signinStill({ tool: "claude", flow: "tool-browser", run: "running", phase: "none", extra: TIMER }) },
    { label: "checking", make: () => signinStill({ tool: "claude", flow: "link-code", run: "running", phase: "checking" }) },
    { label: "done", make: () => signinStill({ tool: "claude", flow: "link-code", run: "done" }) },
    { label: "expired", make: () => signinStill({ tool: "claude", flow: "link-code", run: "cancelled", extra: { expired: true } }) },
    { label: "blocked · no screen", make: () => signinStill({ tool: "claude", flow: "tool-browser", run: "idle", local: false, kinds: ["link-code", "tool-browser"] }) },
    { label: "blocked · not installed", make: () => signinStill({ tool: "codex", flow: "device-code", run: "missing" }) },
    { label: "installing first", make: () => signinStill({ tool: "codex", flow: "device-code", run: "planned", installing: true }) },
  ];
}

/** A sign-in played live by the fake client: `?c=signin-live&scenario=signin-link|signin-page|signin-device|…` (`&manual`: waits for the button). */
export function signinLive(p: Params): HTMLElement {
  const scenario = p.q.get("scenario") ?? "signin-link";
  const client = createFakeClient(scenario, { executor: "signin.cli" });
  // `&slow=<ms>`: the plan answers late (a busy machine), so the wait before the button turns on is seen.
  const slow = Number(p.q.get("slow") ?? 0);
  if (slow > 0) { const plan = client.plan.bind(client); client.plan = t => new Promise(r => setTimeout(r, slow)).then(() => plan(t)); }
  const flow = (p.q.get("flow") ?? { "signin-page": "page-code", "signin-device": "device-code", "signin-email": "email-link", "signin-secret": "secret", "signin-tool": "tool-browser" }[scenario] ?? "link-code") as SigninFlow;
  const tool = p.q.get("tool") ?? (flow === "page-code" ? "rmapi" : flow === "device-code" || flow === "secret" ? "codex" : flow === "email-link" ? "practice" : "claude");
  // `&expire`: the clock jumps 16 minutes at each reading, so the link expires at the second.
  let clock = 0;
  const stores = createSigninStore({
    client, tool, flow, host: REF_HOSTS.local, auto: !p.q.has("manual"),
    ...(p.q.has("expire") ? { now: () => (clock += 16 * 60_000), setTimeout: (fn: () => void, ms: number) => setTimeout(fn, Math.min(ms, 200)) } : {}),
  });
  const e = h("alta-signin", { tool, why: p.lang === "fr" ? "Pour penser, j'ai besoin de ton compte." : "To think, I need your account." }) as HTMLElement & { stores?: unknown };
  e.stores = stores;
  Object.assign(window as object, { __signin: stores.signin, __store: stores.run, __client: client });
  return e;
}
