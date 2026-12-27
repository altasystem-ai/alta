// A channel's own connection for the machine (Settings › Channels, RFC 0040): the card of the executor `channel.connect`
// itself (POST /api/runs/plan { executor, args }), the token typed in its secret field and sent with the agreement only
// (server/lib/secrets.mjs), the run followed, and its proof; or the card of `channel.pair-approve`, the pairing code
// typed in its text field (a plain argument, planned once it is typed). Nothing of an agent changes here: the channels
// add up, and every agent answers on each one connected.
//
// The proof of a connection reads the machine again: the executor's plan says `already` once the runtime holds an
// account of the channel (its read-only probe), the same thing the install's sign-in step checks.
import { useEffect, useRef } from "react";
import { createRunStore, type AltaClient, type RunS, type Text } from "@altasystem/ui-core";

/**
 * A field of the card: the executor's argument it feeds, its label, where its value is found (shown under the label),
 * and whether it is a secret (the default) or text.
 */
export interface ConnectInput { id: "token" | "app_token" | "code"; label: Text; hint?: Text; kind?: "secret" | "text" }

/** The executor that connects a channel to the runtime, and the one that approves a pairing code (core/runs/executors.ts). */
const CONNECT = "channel.connect";
export const PAIR = "channel.pair-approve";
/** The executor that gives each agent its topic in the owner's group. */
export const TOPICS = "channel.topics";
/** The executor that gives the main agent access to the owner's own messages, or takes it back. */
export const READ = "channel.read";
/** The executor that gives each agent its private channel in the owner's workspace. */
export const ROOMS = "channel.rooms";

type El = HTMLElement & Record<string, unknown>;

/**
 * Whether the channel's connection is in place: the plan of `channel.connect` with these arguments says `already`.
 * A refusal or an error reads as not in place.
 */
export async function connectedNow(client: AltaClient, args: Record<string, unknown>): Promise<boolean> {
  try { return !!(await client.plan({ executor: CONNECT, args })).card?.already; } catch { return false; }
}

/**
 * Whether somebody is paired on the channel, as Alta kept it (RFC 0041): the messages no conversation asked for can then
 * be sent there, so that destination can be planned. Nothing is run. A refusal or an error reads as nobody.
 */
export async function pairedNow(client: AltaClient, channel: string): Promise<boolean> {
  try { return !!(await client.plan({ executor: "runtime.bind", args: { kind: "channel", provider: channel, primary: true } })).planId; } catch { return false; }
}

/**
 * The run's state that lets the page go on: connected before (`already`) or by this run (`done`). `again` (the page
 * opened by "Connect again"): by this run only, so the card stays for the new tokens of a channel already connected.
 */
export const readyOf = (s: RunS, again = false): boolean => s.state === "done" || (!again && s.state === "already");

export function ConnectCard({ client, lang, args, inputs, onReady, executor = CONNECT, again = false, start = false, wait = false, values, onState }: {
  client: AltaClient; lang: string; args: Record<string, unknown>; inputs: readonly ConnectInput[];
  onReady: (ready: boolean) => void; executor?: typeof CONNECT | typeof PAIR | typeof TOPICS | typeof ROOMS | typeof READ; again?: boolean;
  /** The person already asked for it with a button of the page: it starts by itself once planned, with no second press. */
  start?: boolean;
  /** The run as it goes, for steps that show a part of it themselves (WhatsApp: its QR code). */
  onState?: (s: RunS) => void;
  /** Not planned yet (a plan holds five minutes): made when it turns false, so it is fresh when it starts. */
  wait?: boolean;
  /** Arguments known only once the card is there (who is admitted), given when `wait` turns false; the card is not made again. */
  values?: Record<string, unknown>;
}) {
  const box = useRef<HTMLDivElement>(null);
  const ready = useRef(onReady);
  ready.current = onReady;
  const state = useRef(onState);
  state.current = onState;
  const held = useRef(wait);
  held.current = wait;
  const plan = useRef<((values?: Record<string, unknown>) => void) | null>(null);
  const key = JSON.stringify(args);

  useEffect(() => {
    const at = box.current;
    if (!at) return;
    const target = { executor, args: JSON.parse(key) as Record<string, unknown> };
    // A text field (the pairing code) is an argument: nothing is planned before it is typed.
    const typed = inputs.some(x => x.kind === "text");
    const store = createRunStore({
      client, target, auto: !typed && !held.current,
      // A pairing, the topics of a group are proven by their run: the executor's own verify (no request left waiting) passed on the server.
      prove: executor === CONNECT ? async () => ((await connectedNow(client, target.args)) ? "pass" as const : "fail" as const) : async () => "pass" as const,
    });
    const make = (tag: string, part: string) => { const e = document.createElement(tag) as El; e.dataset.part = part; e.setAttribute("lang", lang); return e; };
    const nodes: El[] = [];
    let form: El | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (inputs.length) {
      form = make("alta-values-form", "values");
      form.setAttribute("submit", "none");
      form.schema = inputs.map(x => ({ id: x.id, kind: x.kind ?? "secret", label: x.label, ...(x.hint ? { hint: x.hint } : {}) }));
      if (typed) {
        // As the steps of an install do (<alta-step-chain>): the typed value is the target's argument, planned once the
        // field is valid, a moment after the last key.
        const f = form;
        const values = (e: Event) => store.send({ type: "values", values: (e as CustomEvent<{ values: Record<string, unknown> }>).detail.values });
        const plan = (wait: number) => {
          clearTimeout(timer);
          timer = setTimeout(() => { if (!(f as unknown as { problems: number }).problems) store.send({ type: "plan" }); }, wait);
        };
        f.addEventListener("alta-values-change", e => { values(e); plan(400); });
        f.addEventListener("alta-values-submit", e => { values(e); plan(0); });
      }
      nodes.push(form);
    }
    // One thing to do: the field, then one button. What the card writes and the run's lines stay folded (Details).
    const card = make("alta-plan-card", "plan");
    card.setAttribute("no-title", "");
    card.setAttribute("density", "brief");
    // The step says it all: no "a few seconds", no fold, and the button says what it does.
    card.setAttribute("details", "none");
    if (executor === PAIR) card.cta = { en: "Pair the phone", fr: "Appairer le téléphone" };
    // The secret fields go with the agreement only, read when it is pressed (never in a plan).
    if (form) { const f = form; Object.defineProperty(card, "secrets", { get: () => f.secrets, configurable: true }); card.form = f; }
    const progress = make("alta-run-progress", "progress");
    progress.setAttribute("density", "brief");
    for (const e of [card, progress]) e.store = store;
    nodes.push(card, progress);
    at.replaceChildren(...nodes);
    let started = !start;
    // Asked for once more: planned again, and started again by itself when the page asked for that.
    plan.current = values => {
      started = !start;
      if (values) store.send({ type: "values", values });
      store.send({ type: ["failed", "cancelled", "lost", "refused"].includes(store.get().state) ? "retry" : "plan" });
    };
    const off = store.subscribe((s: RunS) => {
      if (!started && !held.current && (s.state === "planned" || (again && s.state === "already"))) {
        started = true;
        const secretsFrom = form?.secrets as Record<string, object> | undefined;
        store.send({ type: "agree", ...(secretsFrom && Object.keys(secretsFrom).length ? { secretsFrom } : {}) });
      }
      state.current?.(s);
      ready.current(readyOf(s, again));
    });
    ready.current(readyOf(store.get(), again));
    return () => { clearTimeout(timer); off(); store.stop(); plan.current = null; at.replaceChildren(); };
  }, [client, key, inputs, lang, executor, again, start]);
  const waited = useRef(wait), given = useRef(values);
  given.current = values;
  useEffect(() => {
    if (waited.current && !wait) plan.current?.(given.current);
    waited.current = wait;
  }, [wait]);

  return <div className="channels-connect" ref={box} />;
}
