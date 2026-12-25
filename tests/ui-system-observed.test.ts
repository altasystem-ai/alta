// The fixture of the System view's browser tests (tests/fixtures/system/observed.json) is what the server writes: the
// same chart and sandbox as tests/system-server.test.ts, with a runtime that answers `observe` (RFC 0004 4d): an agent
// written for an older revision (ObjectModified, observedRevision), an agent no revision asks for (ObjectExtra), an
// automation turned on by hand (wanted off, seen on), a skill gone (ObjectMissing), and what was made by hand (outside).
// When the server's document changes, write the fixture again from this test.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";
import { checkSystem } from "../core/system/document";
import fixture from "./fixtures/system/observed.json";

const env = sandboxEnv();
const HOME = env.ALTA_USER_HOME;
Object.assign(process.env, env);

const T = Date.parse("2026-12-07T13:00:00Z");
const TARGET = "m-test01";
const docPath = join(HOME, ".local/state/alta/system.json");
const readDoc = () => JSON.parse(readFileSync(docPath, "utf8"));
const setTarget = (line: string | null) => {
  const f = join(HOME, ".config/alta/system.toml");
  if (line === null) { rmSync(f, { force: true }); return; }
  mkdirSync(join(HOME, ".config/alta"), { recursive: true });
  writeFileSync(f, `${line}\n`);
};

const CHART = {
  schema: "alta.chart/engine", id: "morning-brief", version: "1.2.0", kind: "agent",
  title: { en: "Morning brief", fr: "Point du matin" }, summary: { en: "A brief.", fr: "Un point." },
  author: "someone", license: "MIT", price: "free", origin: "community",
  support: { platforms: [{ os: "macos" }] }, capabilities: ["install"],
  needs: { mind: {}, channel: {} },
  values: { weekly: { kind: "choice", label: { en: "Weekly?", fr: "Chaque semaine ?" }, choices: [{ id: "no", label: { en: "No", fr: "Non" }, recommended: true }, { id: "yes", label: { en: "Yes", fr: "Oui" } }] } },
  agents: [{ id: "brief", name: { en: "Brief", fr: "Brief" }, summary: { en: "Writes the morning brief.", fr: "Écrit le point du matin." }, files: [], model: "need:mind", permissions: { tools: { allow: [], deny: [] } } }],
  skills: [{ slug: "summarize", path: "skills/summarize" }],
  automations: [
    { key: "daily", title: { en: "Every morning", fr: "Chaque matin" }, agent: "brief", schedule: { daily: "08:00" }, message: "m.md", spends: "model" },
    { key: "weekly", title: { en: "Every week", fr: "Chaque semaine" }, agent: "brief", schedule: { daily: "08:00" }, message: "m.md", spends: "model", when: { value: "weekly", is: ["yes"] } },
  ],
  parts: [],
  proofs: { ready: [], alive: [{ id: "ran", check: { type: "automation", key: "daily", ranWithinHours: 26 }, every: "1h", repair: ["rerun"] }] },
  repairs: [{ id: "rerun", kind: "automation.rerun", args: { key: "daily" } }],
};

function install() {
  const folder = mkdtempSync(join(tmpdir(), "chart-"));
  writeFileSync(join(folder, "chart.json"), JSON.stringify(CHART));
  mkdirSync(join(folder, "skills/summarize"), { recursive: true });
  writeFileSync(join(folder, "skills/summarize/SKILL.md"), "---\nname: Summarize notes\ndescription: Summarizes.\n---\n# Summarize\n");
  const d = join(HOME, ".local/state/alta/charts/morning-brief");
  mkdirSync(d, { recursive: true });
  writeFileSync(join(d, "release.json"), JSON.stringify({ chart: "morning-brief", version: "1.2.0", revision: 3, digest: "x", values: {}, installedAt: "2026-12-01T08:00:00Z", conditions: { "part-bind-need-mind": { state: "Ready", since: "2026-12-01T08:00:00Z" } }, folder, render: {}, bindings: { mind: "claude" }, pinned: true, pinReason: "keep" }));
}

// The fake readings: the automation ran, the Claude sign-in fails.
const check = async (k: { type: string }) => ({ status: k.type === "signin" ? "fail" : "pass" });
const run = async () => { throw new Error("no repair runs in this test"); };
// The runtime cannot tell here (the comparison with what it holds: tests/system-sync.test.ts).
// What the runtime answers: the agent written for revision 2 (the release is at 3), an agent of this chart that no
// revision asks for any more, the automation on although no part turned it on, the skill gone, and an agent and an
// automation made by hand.
const own = { chart: "morning-brief", revision: 2 };
const observe = async () => ({
  agents: [{ agent: "brief", owner: own, present: true }, { agent: "old", owner: own, present: true }, { agent: "mine", present: true }],
  automations: [{ key: "daily", agent: "brief", owner: own, state: "on", lastRun: { at: "2026-12-07T08:00:00.000Z", ok: true } }, { key: "by-hand", agent: "mine", state: "off" }],
  skills: [],
});


it("the document the server writes from them is the fixture the System view is checked with (tests/ui/system.spec.ts)", async () => {
  install();
  const guard = await import("../server/charts/guard.mjs" as any);
  setTarget('target = "m-test01"');
  await guard.guardOnce({ caps: {}, now: T, check, run, observe });
  const doc = readDoc();
  expect(checkSystem(doc)).toEqual([]);
  // When the runtime was read is the clock's: the fixture has the document's `at` there.
  for (const r of doc.releases) for (const o of r.objects) if (["agent", "skill", "automation"].includes(o.kind) && o.readAt) o.readAt = doc.at;
  expect(doc).toEqual(fixture);
  // Every state of the sync axis is in it.
  const reasons = doc.releases[0].objects.map((o: any) => o.reason);
  for (const r of ["ObjectModified", "ObjectMissing", "ObjectExtra"]) expect(reasons).toContain(r);
  expect(doc.releases[0].observedRevision).toBe(2);
  expect(doc.outside).toEqual([{ kind: "agent", id: "mine" }, { kind: "automation", id: "by-hand" }]);
});
