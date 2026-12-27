// What a run says as it moves (alta-event-0.1 §3): the events between two states of the same run. Every engine saves
// a run each time it moves (server/flows/store.mjs `saveRun`), so the events are born in one place, the same on the
// local engine and on Inngest. Pure. An event's id is made of the run, the instance and its attempt: the same move
// seen twice gives the same id.

import type { Flow } from "../flows/flow";
import { runError, type Run, type StepRun } from "../flows/run";
import { saidEn } from "../flows/said";
import { MAX_EVENT_TEXT, type EventValue } from "./events";

export interface RunEvent { id: string; name: string; at: string; data: Record<string, EventValue> }

const ms = (from?: string, to?: string) => (from && to ? Math.max(0, Date.parse(to) - Date.parse(from)) : undefined);
const clean = (o: Record<string, EventValue | undefined>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== "")) as Record<string, EventValue>;
const ENDED = ["done", "failed", "cancelled"];

/** The events of the move from `before` (null: the run did not exist) to `after`. */
export function runEvents(flow: Flow, before: Run | null, after: Run): RunEvent[] {
  const out: RunEvent[] = [];
  const depth = after.cause?.depth;
  const base = { run: after.id, flow: after.flow.id, depth };
  const say = (id: string, name: string, at: string | undefined, data: Record<string, EventValue | undefined>) =>
    out.push({ id: `${after.id}.${id}`, name, at: at ?? after.endedAt ?? after.startedAt, data: clean(data) });

  if (!before) say("started", "flow.run.started", after.startedAt, { ...base, version: after.flow.version, engine: after.engine, cause: after.cause?.event });

  for (const [key, now] of Object.entries(after.steps)) {
    const was: StepRun | undefined = before?.steps[key];
    const step = flow.steps.find(s => s.id === now.step);
    if (!step) continue;
    const began = now.attempt > (was?.attempt ?? 0);
    const wasGoing = began || was?.state === "running" || was?.state === "asking";
    const at = `${key}#${now.attempt}`;
    const where = { ...base, step: now.step, item: now.item, round: now.round, attempt: now.attempt };
    const who = step.by === "agent" ? { agent: step.agent, via: "flow", ...where, chart: flow.chart } : null;
    if (began) {
      if (step.by === "human") say(`${at}.asked`, "person.asked", now.startedAt, { ...where, ask: step.ask });
      else say(`${at}.started`, "flow.step.started", now.startedAt, { ...where, by: step.by, agent: step.agent });
      if (who) say(`${at}.agent-asked`, "agent.asked", now.startedAt, who);
    }
    if (!wasGoing || now.state === "running" || now.state === "asking") continue;
    // What it ended in. A no that sent the work back leaves the instance waiting again, with nothing of its own:
    // the comment it gave is on the step the work went back to.
    const failedTry = now.state === "waiting" && now.tries > (was?.tries ?? 0);
    const saidNo = (now.state === "waiting" && !failedTry && Object.entries(after.steps).some(([k, x]) => x.comments.length > (before?.steps[k]?.comments.length ?? 0) && x.comments[x.comments.length - 1].from === key))
      || (now.state === "failed" && now.verdict === "no");
    const ended = now.endedAt ?? (saidNo ? lastComment(after, key) : undefined);
    const took = ms(now.startedAt ?? was?.startedAt, ended);
    const round = saidNo && now.state === "waiting" ? was?.round ?? now.round : now.round;
    const here = { ...where, round };
    const agent = who ? { ...who, round } : null;
    if (now.state === "done" || saidNo) {
      const verdict = saidNo ? "no" : now.verdict;
      // A pick says how many items were kept: none when its no sent the work back.
      const picked = step.ask === "pick" ? (saidNo ? 0 : now.picked) : undefined;
      if (step.by === "human") say(`${at}.answered`, "person.answered", ended, { ...here, ask: step.ask, ms: took, verdict, picked });
      else say(`${at}.done`, "flow.step.done", ended, { ...here, by: step.by, agent: step.agent, ms: took, verdict });
      if (agent) say(`${at}.agent-answered`, "agent.answered", ended, { ...agent, ms: took, verdict });
      // What the step says of its own when it is done (`emits`): the flow's facts, and where it comes from.
      if (now.state === "done") for (const [n, e] of (step.emits ?? []).entries()) {
        const facts: Record<string, EventValue | undefined> = {};
        for (const [k, v] of Object.entries(e.data ?? {})) {
          if (typeof v !== "object") { facts[k] = v; continue; }
          const got = step.each === v.from ? now.item : after.inputs[v.from];
          if (typeof got === "string") facts[k] = got.slice(0, MAX_EVENT_TEXT);
        }
        say(`${at}.emit-${n}`, e.event, ended, { ...facts, run: after.id, flow: after.flow.id, step: now.step, depth });
      }
    } else if (now.state === "failed" || failedTry) {
      const error = now.error && saidEn(now.error).slice(0, 300);
      if (step.by !== "human") say(`${at}.failed`, "flow.step.failed", ended, { ...here, by: step.by, agent: step.agent, ms: took, error, again: failedTry });
      if (agent) {
        if (now.refused) say(`${at}.agent-refused`, "agent.refused", ended, { ...agent, ms: took, reason: error });
        else say(`${at}.agent-failed`, "agent.failed", ended, { ...agent, ms: took, error, again: failedTry });
      }
    }
  }

  if (ENDED.includes(after.state) && after.state !== before?.state) {
    const took = ms(after.startedAt, after.endedAt);
    const why = runError(after);
    const common = { ...base, version: after.flow.version, engine: after.engine, ms: took };
    // A run taken up again may fail again: each failure has its own id, by when it came.
    if (after.state === "done") say("done", "flow.run.done", after.endedAt, common);
    else if (after.state === "failed") say(`failed.${Date.parse(after.endedAt ?? "") || 0}`, "flow.run.failed", after.endedAt, { ...common, error: why && saidEn(why).slice(0, 300) });
    else say("cancelled", "flow.run.cancelled", after.endedAt, common);
  }
  return out;
}

const lastComment = (run: Run, from: string) => Object.values(run.steps).flatMap(x => x.comments).filter(c => c.from === from).map(c => c.at).sort().pop();
