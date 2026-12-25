// The run engine over HTTP: plan (read only), run (agreement), state with live progress, cancel, undo, and the one
// click of an executor that writes nothing. The capability is the executor's, checked by the engine; an unsupported
// executor answers 409 before any probe.
//
// A plan is asked either with the executor and its plain arguments ({ executor, args }), or from a quest step of this
// server's game ({ quest, step, values }): the server then finds the step itself and turns the typed values and the
// save's answers into arguments with the core's resolveArgs. Secrets never go in a plan: they come with the agreement
// (`secrets`, server/lib/secrets.mjs), behind the same token, Host and Origin checks as every route, and are never
// in a response. The body of an agreement is 16 KB at most.

import { readBody, send } from "../http.mjs";
import { askedBy, quests } from "../game.mjs";
import { readSave } from "../save.mjs";
import { engine } from "../runs/index.mjs";
import { NEEDS } from "../exec/alta.mjs";
import { partTag } from "../charts/conditions.mjs";
import { refreshSoon } from "../system/refresh.mjs";
import { startRemoval } from "../charts/removal.mjs";
import { installedChart } from "../lib/charts.mjs";
import { consent, isAdding } from "../lib/releases.mjs";
import { describeHost } from "../lib/mode.mjs";
import { hasShell, showDialog, waiting } from "../lib/sysdialog.mjs";
import { core } from "../lib/core.mjs";

const FC = await core("charts/plan-uid.ts");

// A refusal goes to the server's log too (its code and problems, never a value typed in the page): a card that only
// says "could not be prepared" can then be explained afterwards.
const reply = async (res, fn, what = "") => {
  try { return send(res, 200, await fn()); } catch (e) {
    const status = e.status ?? 500, body = e.body ?? { error: e.status ? e.message : "server error" };
    const problems = Array.isArray(body.problems) ? ` (${body.problems.slice(0, 3).map(String).join("; ").slice(0, 300)})` : "";
    if (what) console.error(`${new Date().toISOString()} ${what} refused ${status}: ${String(body.error ?? "").slice(0, 120)}${problems}${status >= 500 && e.message ? ` [${String(e.message).slice(0, 200)}]` : ""}`);
    return send(res, status, body);
  }
};
/**
 * The plans of a part of a chart still being added (alta-chart §14, "Before the agreement"), by plan id: agreeing to the
 * first part is agreeing to the chart, so its release is written before the part runs, whatever page asked.
 */
const firstParts = new Map();
/** The chart being added whose install this step is a part of, as its consent takes it, or null. */
function addedBy({ quest, step }) {
  const own = String(step?.id ?? "").startsWith("part-") ? FC.planUidOf(quest?.uid) : null;
  if (own?.what !== "install") return null;
  const space = own.project ? `${own.space}@${own.project}` : own.space;
  return isAdding(own.chart, space) ? { id: own.chart, ...(space ? { space } : {}) } : null;
}
/** The plans of a step of a removal not begun, by plan id: agreeing to one is agreeing to remove the chart. */
const removals = new Map();
/** The chart this step would begin to remove, or null (not a removal's step, or the removal is under way). */
function removalOf({ quest, step }) {
  const own = String(step?.id ?? "").startsWith("undo-") ? FC.planUidOf(quest?.uid) : null;
  if (own?.what !== "remove") return null;
  const space = own.project ? `${own.space}@${own.project}` : own.space;
  return installedChart(own.chart, space)?.release.removing ? null : { id: own.chart, space };
}
const remember = (map, planId, x) => { map.set(planId, x); if (map.size > 100) map.delete(map.keys().next().value); };
const fail = (status, error, extra = {}) => Object.assign(new Error(error), { status, body: { error, ...extra } });
const ID = /^[a-z0-9_][a-z0-9.\-_]{0,79}$/;
/** A quest uid: an id, or the uid of a project instance's generated quest (`core.<space>.<chart>@<project>.install`). */
const questUid = q => typeof q === "string" && (ID.test(q) || (q.length <= 160 && FC.planUidOf(q)?.project !== undefined));

/** The step `step` of the quest `quest` in this server's game (never a step sent by the page), with its quest. */
async function findStep(quest, step) {
  if (!questUid(quest) || typeof step !== "string" || !ID.test(step)) throw fail(400, "bad request", { problems: ["quest and step are ids"] });
  // The quests only: a plan never waits for the checks of the whole game (GET /api/game runs them).
  // A chart's generated install quest is asked by its uid: a chart a `from` quest plays serves it only when asked.
  const { g } = await quests({ install: askedBy(quest), remove: [quest] });
  for (const b of g?.branches ?? []) for (const q of b.quests ?? []) if (q.uid === quest) {
    const s = (q.steps ?? []).find(x => x.id === step);
    if (s) return { quest: q, step: s };
  }
  throw fail(404, "unknown step");
}

/**
 * The step with the arguments a person chose to settle what stopped it (`settle`): only those a need offers (NEEDS,
 * `settle[].args`), added to the step's own run. It stays that step: its run is the part's.
 */
function settled(step, settle) {
  if (settle === undefined) return step;
  const offered = Object.values(NEEDS).flatMap(n => n.settle ?? []).some(x => x.args && JSON.stringify(x.args) === JSON.stringify(settle));
  if (!offered || step.run?.do !== "setup.alta-apply") throw fail(400, "bad inputs", { problems: ["settle is one of the choices the step gave"] });
  return { ...step, run: { ...step.run, args: { ...step.run.args, ...settle } } };
}

/** What a plan or a one click asks: { executor, args } or { quest, step, values, settle }. */
async function target(b) {
  if (b?.secrets !== undefined) throw fail(400, "secret-in-args", { problems: ["a secret goes with the agreement, never in a plan"] });
  if (b?.quest !== undefined || b?.step !== undefined) {
    const { quest, step } = await findStep(b.quest, b.step);
    // A part step of a chart's install: its run writes the part's condition (server/charts/conditions.mjs).
    // Planned before the chart is accepted (a page prepares the card while the consent is being saved), it is no part
    // of an installed chart yet: asked again once the plan is agreed to.
    return { step: settled(step, b.settle), added: addedBy({ quest, step }), removal: removalOf({ quest, step }), tag: partTag(quest, step) ?? (() => partTag(quest, step)), values: b.values ?? {}, answers: (await readSave()).answers ?? {} };
  }
  return { executor: String(b?.executor ?? ""), args: b?.args ?? {} };
}

export default [
  { method: "GET", path: "/api/runs", handler: (req, res) => send(res, 200, { executors: engine.list() }) },
  {
    method: "POST", path: "/api/runs/plan", handler: (req, res) => reply(res, async () => {
      const t = await target(await readBody(req, 32 * 1024));
      if (!t.step) return engine.plan(t.executor, t.args);
      const p = await engine.planStep(t.step, t.values, t.answers, { tag: t.tag });
      if (t.added && p.planId) remember(firstParts, p.planId, t.added);
      if (t.removal && p.planId) remember(removals, p.planId, t.removal);
      return p;
    }, "plan"),
  },
  {
    method: "POST", path: "/api/runs/run", handler: (req, res) => reply(res, async () => {
      const b = await readBody(req, 16 * 1024);
      const added = firstParts.get(b?.planId);
      if (added && b.agree === true) { await consent(added, describeHost()); firstParts.delete(b.planId); }
      const removal = removals.get(b?.planId);
      return engine.run(b?.planId, {
        agree: b?.agree, executor: b?.executor, secrets: b?.secrets, way: b?.way,
        // Only once the engine takes the agreement: a plan expired or refused begins no removal.
        ...(removal ? { agreed: async () => { await startRemoval(removal.id, removal.space); removals.delete(b.planId); refreshSoon(); } } : {}),
      });
    }, "agreement"),
  },
  {
    method: "POST", path: "/api/runs/direct", handler: (req, res) => reply(res, async () => {
      const t = await target(await readBody(req, 32 * 1024));
      return t.step ? engine.direct(null, null, { ...t, click: true }) : engine.direct(t.executor, t.args, { click: true });
    }),
  },
  // Secrets typed in the page, checked with their own service before the agreement (read only: nothing kept).
  {
    method: "POST", path: "/api/runs/secrets/check", handler: (req, res) => reply(res, async () => {
      const b = await readBody(req, 16 * 1024);
      return engine.checkSecrets(String(b?.executor ?? ""), b?.args ?? {}, b?.secrets);
    }, "secret check"),
  },
  // What the player types while a run goes (the code a sign-in page shows): a secret, never in a URL or a response.
  {
    method: "POST", path: "/api/runs/input", handler: (req, res) => reply(res, async () => {
      const b = await readBody(req, 8 * 1024);
      return engine.input(b?.id, b);
    }),
  },
  { method: "POST", path: "/api/runs/cancel", handler: (req, res) => reply(res, async () => { const b = await readBody(req, 4 * 1024); return engine.cancel(b?.id ?? b?.run); }) },
  { method: "POST", path: "/api/runs/undo", handler: (req, res) => reply(res, async () => { const b = await readBody(req, 4 * 1024); return engine.undo(b?.id); }) },
  // A system window waits for the player (macOS's password dialog of a background install, ../lib/sysdialog.mjs):
  // what and since when, and whether the Mac app can step aside to show it. Never what is typed there.
  { method: "GET", path: "/api/runs/waiting", handler: (req, res) => send(res, 200, { waiting: waiting(), app: hasShell() }) },
  { method: "POST", path: "/api/runs/waiting/show", handler: (req, res) => send(res, 200, { shown: showDialog() }) },
  { method: "GET", path: "/api/runs/:id", handler: (req, res, url, p) => { const r = engine.get(p.id); return r ? send(res, 200, r) : send(res, 404, { error: "unknown run" }); } },
];
