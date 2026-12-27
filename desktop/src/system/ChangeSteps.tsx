// The steps of a default just changed (ChangeDrawer), played one after the other in the drawer, in the order of the
// plan the owner agreed to: a sign-in (<alta-signin>), then each part that runs again. The parts are what was agreed to,
// so they run at once: a service turned off stops right away. A part's own card comes back only when it needs the person
// (a secret to type, something missing, another try).
import { useEffect, useRef, useState } from "react";
import { createRunStore, type AltaClient, type BindingPlan, type BindingResult, type SystemSource } from "@altasystem/ui-core";
import { textIn, type Lang } from "../i18n/strings";
import { proveSignin } from "./signin-proof";
import { t } from "./strings-accounts";

type Step = NonNullable<BindingPlan["follow"][number]["plan"]>["steps"][number];
type El = HTMLElement & Record<string, unknown>;

/** The steps to play of the instances that changed, each once; none when one of them has a page of its own (a channel). */
export function playable(plan: BindingPlan, result: BindingResult): Step[] {
  const changed = new Set(result.changed.map(c => c.instance)), signins = new Set(result.signins.map(s => `signin-${s.id}`));
  const steps = plan.follow.filter(f => changed.has(f.instance)).flatMap(f => f.plan?.steps ?? [])
    // An account connected already is not asked again.
    .filter(s => s.run.do !== "signin.cli" || signins.has(s.id));
  if (steps.some(s => s.run.do.startsWith("channel."))) return [];
  return [...new Map(steps.map(s => [JSON.stringify(s.run), s])).values()];
}

export function ChangeSteps({ plan, steps, lang, client, source, onDone }: { plan: BindingPlan; steps: Step[]; lang: Lang; client: AltaClient; source: SystemSource; onDone(): void }) {
  const [at, setAt] = useState(0);
  const box = useRef<HTMLDivElement>(null), done = useRef(onDone);
  done.current = onDone;
  const step = steps[at], key = step && JSON.stringify(step.run), provider = plan.provider;
  const signin = step?.id.replace(/^signin-/, "");
  useEffect(() => {
    const el = box.current;
    if (!el || !key) return;
    const run = JSON.parse(key) as Step["run"];
    const make = (tag: string, part: string) => { const e = document.createElement(tag) as El; e.dataset.part = part; e.setAttribute("lang", lang); return e; };
    const next = () => { done.current(); setAt(i => i + 1); };
    if (run.do === "signin.cli") {
      const s = make("alta-signin", "signin");
      for (const k of ["tool", "flow", "hosts"]) if (typeof run.args[k] === "string") s.setAttribute(k, run.args[k] as string);
      s.prove = () => proveSignin(source, { connection: `provider/${provider}`, signin });
      s.addEventListener("alta-signin-done", next, { once: true });
      el.replaceChildren(s);
      return () => { s.removeEventListener("alta-signin-done", next); el.replaceChildren(); };
    }
    const store = createRunStore({ client, target: { executor: run.do, args: run.args }, auto: true, proof: "word" });
    const card = make("alta-plan-card", "plan"), progress = make("alta-run-progress", "progress");
    card.setAttribute("no-title", "");
    for (const e of [card, progress]) e.store = store;
    el.replaceChildren(card, progress);
    let agreed = false, ended = false;
    card.hidden = true;
    const off = store.subscribe(s => {
      const ready = s.state === "planned" || s.state === "already";
      if (ready && !agreed && !s.plan?.secretIds?.length) { agreed = true; store.send({ type: "agree" }); return; }
      if (ready || ["blocked", "missing", "stale", "off", "unavailable", "plan-error", "refused"].includes(s.state)) card.hidden = false;
      else if (s.state === "running" || s.state === "done") card.hidden = true;
      if (s.state === "done" && !ended) { ended = true; next(); }
    });
    return () => { off(); store.stop(); el.replaceChildren(); };
  }, [key, provider, signin, lang, client, source]);
  return (
    <section className="sys-changes" aria-label={t(lang, "change.steps")} data-part="change-steps" data-state={step ? "playing" : "done"}>
      <h3 className="sys-changes-h">{t(lang, "change.steps")}</h3>
      {step ? <p className="sys-done-head">{textIn(step.title, lang)}</p> : <p role="status">{t(lang, "change.steps.done")}</p>}
      <div className="sys-signin" ref={box} />
    </section>
  );
}
