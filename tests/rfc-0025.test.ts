// RFC 0025, the skills made on a machine (docs/standards/alta-skill-0.1.md): the pure rules of a skill folder and of
// its document, the store on disk, a flow that names a skill (the engine keeps it when the run ends done, or the run
// fails with the reason), and the executor skill.give on the fake OpenClaw (a plan that only reads, a copy into the
// agent's own skills, the folder already there moved to the archive, who has which revision). Temporary home.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkFlow, type Flow } from "../core/flows/flow";
import { delivered, type Run } from "../core/flows/run";
import { readableFront, skillDocProblems, skillFolderProblems, skillFront, withCurrent, withGiven, withRevision, type SkillEntry } from "../core/skills/store";
import { calls, sandboxEnv } from "./helpers/server";

const home = mkdtempSync(join(tmpdir(), "alta-rfc-0025-"));
Object.assign(process.env, sandboxEnv(home));
process.env.HOME = home;
process.env.ALTA_FLOWS_HOME = join(home, "flows");
const store = await import("../server/skills/store.mjs" as any);
const { createEngine } = await import("../server/runs/engine.mjs" as any);
const { createLocalEngine } = await import("../server/flows/local.mjs" as any);
const flows = await import("../server/flows/store.mjs" as any);

const MD = (name: string, body = "How to stand.") => `---\nname: ${name}\ndescription: Answer questions on ${name}.\n---\n\n# ${name}\n\n${body}\n`;
const file = (path: string, bytes = 10): SkillEntry => ({ path, bytes, kind: "file" });

describe("a skill folder", () => {
  it("needs a SKILL.md with a name and a description", () => {
    expect(skillFolderProblems([], undefined)).toEqual(["no SKILL.md in the folder"]);
    expect(skillFolderProblems([file("SKILL.md")], "# no front matter")[0]).toMatch(/front matter/);
    expect(skillFolderProblems([file("SKILL.md")], "---\nname: Qi Gong\ndescription: x\n---\n")[0]).toMatch(/name is 1 to 63 lowercase/);
    expect(skillFolderProblems([file("SKILL.md")], "---\nname: qigong\n---\n")[0]).toMatch(/description/);
    expect(skillFront(MD("qigong"))).toEqual({ name: "qigong", description: "Answer questions on qigong." });
    // Only a plain description with a colon in it is written again, whole, even on two lines.
    const front = (d: string) => `---\nname: x\n${d}\nlicense: MIT\n---\n\nBody: here\n`;
    for (const d of ["description: Plain.", "description: \"Quoted: yes\"", "description: >\n  Folded: yes", "description: At http://example.org"]) expect(readableFront(front(d))).toBe(front(d));
    expect(readableFront(front("description: Use it: one\n  two"))).toBe(front('description: "Use it: one two"'));
    expect(skillFolderProblems([file("SKILL.md"), { path: "references", bytes: 0, kind: "dir" }, file("references/a.md")], MD("qigong"))).toEqual([]);
  });
  it("holds text only: no link, no hidden file, no program, within its size", () => {
    const md = MD("qigong");
    expect(skillFolderProblems([file("SKILL.md"), { path: "out", bytes: 0, kind: "link" }], md)[0]).toMatch(/no link/);
    expect(skillFolderProblems([file("SKILL.md"), file(".env")], md)[0]).toMatch(/hidden/);
    expect(skillFolderProblems([file("SKILL.md"), file("run.sh")], md)[0]).toMatch(/text only/);
    expect(skillFolderProblems([file("SKILL.md"), file("big.md", 3 * 1024 * 1024)], md)[0]).toMatch(/bytes/);
    expect(skillFolderProblems([file("SKILL.md"), ...Array.from({ length: 200 }, (_, i) => file(`r/${i}.md`))], md)[0]).toMatch(/201 files/);
  });
});

describe("the document of a skill", () => {
  it("a new revision becomes current, unless the owner pinned one; the same run adds one revision", () => {
    const a = withRevision(null, "qigong", "d", { at: "2026-12-14T10:00:00Z", flow: "learn-topic", run: "r1" });
    expect(a).toMatchObject({ n: 1, added: true, doc: { current: 1 } });
    expect(withRevision(a.doc, "qigong", "d", { at: "2026-12-14T10:05:00Z", flow: "learn-topic", run: "r1" })).toMatchObject({ n: 1, added: false });
    const b = withRevision(a.doc, "qigong", "d2", { at: "2026-12-15T10:00:00Z", flow: "learn-topic", run: "r2" });
    expect(b.doc).toMatchObject({ current: 2, description: "d2" });
    const back = withCurrent(b.doc, 1)!;
    expect(back).toMatchObject({ current: 1, pinned: true });
    expect(withRevision(back, "qigong", "d3", { at: "2026-12-16T10:00:00Z", run: "r3" }).doc).toMatchObject({ current: 1, revisions: [{ n: 1 }, { n: 2 }, { n: 3 }] });
    expect(withCurrent(back, 2)).toMatchObject({ current: 2 });
    expect(withCurrent(back, 2)!.pinned).toBeUndefined();
    expect(withCurrent(back, 9)).toBeNull();
    expect(skillDocProblems(withGiven(b.doc, "guide", 2, "2026-12-15T11:00:00Z"))).toEqual([]);
    expect(skillDocProblems({ ...b.doc, given: [{ agent: "guide", revision: 7, at: "x" }] })[0]).toMatch(/a revision of this skill/);
    expect(skillDocProblems({ ...b.doc, extra: 1 })[0]).toMatch(/unknown key/);
  });
});

describe("the store", () => {
  it("keeps a folder as a revision, refuses one that is not a skill, and never keeps a link", () => {
    const from = join(home, "made/breath");
    mkdirSync(join(from, "references"), { recursive: true });
    writeFileSync(join(from, "SKILL.md"), MD("breath"));
    writeFileSync(join(from, "references/a.md"), "# a");
    expect(store.keepSkill(from, { flow: "f", run: "run-000001" })).toEqual({ ok: true, slug: "breath", revision: 1, added: true });
    expect(store.keepSkill(from, { flow: "f", run: "run-000001" })).toEqual({ ok: true, slug: "breath", revision: 1, added: false });
    expect(store.keepSkill(from, { flow: "f", run: "run-000002" })).toMatchObject({ revision: 2 });
    expect(readdirSync(join(store.skillsRoot(), "breath/revisions")).sort()).toEqual(["1", "2"]);
    expect(store.listSkills().map((d: any) => [d.slug, d.current])).toContainEqual(["breath", 2]);
    symlinkSync("/etc/hosts", join(from, "hosts.md"));
    expect(store.keepSkill(from, { run: "run-000003" })).toMatchObject({ ok: false, error: expect.stringMatching(/no link/) });
    expect(store.keepSkill(join(home, "nowhere"), {})).toEqual({ ok: false, error: "no skill folder" });
    expect(store.readSkill("breath").revisions).toHaveLength(2);
  });
});

describe("a flow that names a skill", () => {
  const folder = join(home, "flow-skill");
  const flow: Flow = {
    schema: "alta.flow/0.1", id: "make-skill", version: "0.1.0", title: { en: "Make a skill", fr: "Fabriquer une compétence" },
    inputs: { name: { kind: "text", label: { en: "Name", fr: "Nom" } } },
    steps: [{ id: "write", title: { en: "Write", fr: "Écrire" }, by: "script", run: "write.mjs", writes: ["made"], timeout: "1m" }],
    outputs: ["made"], skills: ["made"],
  } as Flow;
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, "flow.json"), JSON.stringify(flow));
  writeFileSync(join(folder, "write.mjs"), `import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const input = JSON.parse(readFileSync(0, "utf8"));
const name = input.inputs.name;
writeFileSync(join(input.writes.made, "SKILL.md"), name === "bad" ? "# nothing\\n" : \`---\\nname: \${name}\\ndescription: A skill made by a flow.\\n---\\n\\n# \${name}\\n\`);
console.log(JSON.stringify({ note: "written" }));
`);

  it("the validator knows `skills`: a name a step writes, once, by a step with no each", () => {
    expect(checkFlow(flow, { files: ["flow.json", "write.mjs"] })).toEqual([]);
    expect(checkFlow({ ...flow, skills: ["nothing"] } as Flow, { files: ["flow.json", "write.mjs"] })).toEqual(["skills: nothing is written by no step (flow.skills)"]);
    expect(checkFlow({ ...flow, skills: ["made", "made"] } as Flow, { files: ["flow.json", "write.mjs"] })).toEqual(["skills: made is listed twice (flow.skills)"]);
  });
  it("delivered: a done run lists what was kept, or fails with the reason", () => {
    const run = { state: "done", steps: {} } as unknown as Run;
    expect(delivered(run, [{ name: "made", ok: true, slug: "posture", revision: 3 }], "t").skills).toEqual([{ name: "made", skill: "posture", revision: 3 }]);
    expect(delivered(run, [{ name: "made", ok: false, error: "no SKILL.md in the folder" }], "t")).toMatchObject({ state: "failed", error: { en: "the skill made was not kept: no SKILL.md in the folder" } });
    expect(delivered({ ...run, state: "running" } as Run, [{ name: "made", ok: false, error: "x" }], "t").state).toBe("running");
  });
  it("on the local engine: the run ends done with the skill in the store; a folder that is not a skill fails the run", async () => {
    flows.approve(folder);
    const engine = createLocalEngine({});
    const run = engine.start({ folder, inputs: { name: "posture" }, id: "20261214-posture" });
    await engine.idle(run.id);
    expect(engine.get(run.id)).toMatchObject({ state: "done", skills: [{ name: "made", skill: "posture", revision: 1 }] });
    expect(readFileSync(join(store.revisionDir("posture", 1), "SKILL.md"), "utf8")).toContain("name: posture");
    const bad = engine.start({ folder, inputs: { name: "bad" }, id: "20261214-badskill" });
    await engine.idle(bad.id);
    expect(engine.get(bad.id)).toMatchObject({ state: "failed", error: { en: expect.stringMatching(/^the skill made was not kept: .*front matter/) } });
    expect(engine.get(bad.id).steps.write.state).toBe("done");
  });
});

describe("skill.give", () => {
  const caps = { ask: true, install: true, setup: true, forge: false, pay: false };
  const mac = { os: "macos", arch: "arm64", mode: "local", has: ["gui", "terminal", "audio", "keychain"] };
  const engine = () => createEngine({ caps, host: mac });
  const target = join(home, ".openclaw/workspace/skills/posture");
  const writesOf = (n: number) => calls(home).slice(n).filter(c => c.bin === "openclaw" && !["agents list"].includes(c.argv.slice(0, 2).join(" ")));

  it("refuses a skill or a revision the store does not have, and an agent OpenClaw does not know", async () => {
    const status = async (p: Promise<unknown>) => { try { await p; return 200; } catch (e: any) { return e.status; } };
    expect(await status(engine().plan("skill.give", { skill: "unknown", agent: "main" }))).toBe(400);
    expect(await status(engine().plan("skill.give", { skill: "posture", agent: "main", revision: "9" }))).toBe(400);
    expect(await status(engine().plan("skill.give", { skill: "posture", agent: "Main" }))).toBe(400);
    const p = await engine().plan("skill.give", { skill: "posture", agent: "nobody" });
    expect(p.card.blocked).toMatchObject({ en: expect.stringMatching(/no agent nobody/), fr: expect.stringMatching(/nobody/) });
  });
  it("copies the current revision into the agent's own skills after the agreement; the store notes who has it", async () => {
    const e = engine();
    const n0 = calls(home).length;
    const p = await e.plan("skill.give", { skill: "posture", agent: "main" });
    expect(writesOf(n0)).toEqual([]);
    expect(existsSync(target)).toBe(false);
    expect(p.card).toMatchObject({ title: { en: "Give the skill posture to “Main agent”", fr: "Donner la compétence posture à « Agent principal »" }, undo: { how: "none" } });
    expect(p.card.body.en).toContain("version 1");
    expect(p.card.body.fr).toContain("version 1");
    expect(p.card.writes[0]).toMatch(/workspace\/skills\/posture\/$/);
    const r = await e.run(p.planId, { agree: true, wait: true });
    expect(r).toMatchObject({ state: "ok", result: { ok: true, skill: "posture", revision: 1 } });
    expect(readFileSync(join(target, "SKILL.md"), "utf8")).toContain("name: posture");
    expect(store.readSkill("posture").given).toMatchObject([{ agent: "main", revision: 1 }]);
    expect((await e.plan("skill.give", { skill: "posture", agent: "main" })).card.already).toBe(true);
  });
  it("a later revision replaces it: the folder already there goes to the archive", async () => {
    const from = join(home, "made/posture2");
    mkdirSync(from, { recursive: true });
    writeFileSync(join(from, "SKILL.md"), MD("posture", "Second revision."));
    expect(store.keepSkill(from, { flow: "make-skill", run: "run-000009" })).toMatchObject({ revision: 2 });
    const e = engine();
    const p = await e.plan("skill.give", { skill: "posture", agent: "main" });
    expect(p.card.body.en).toMatch(/version 2.*goes to the archive first/);
    const r = await e.run(p.planId, { agree: true, wait: true });
    expect(r.state).toBe("ok");
    expect(readFileSync(join(target, "SKILL.md"), "utf8")).toContain("Second revision.");
    expect(readFileSync(join(r.result.archived, "SKILL.md"), "utf8")).not.toContain("Second revision.");
    expect(store.readSkill("posture").given).toMatchObject([{ agent: "main", revision: 2 }]);
    // a reference changed and nothing else: the folder is not the same
    mkdirSync(join(from, "references"), { recursive: true });
    writeFileSync(join(from, "references", "how.md"), "One.\n");
    expect(store.keepSkill(from, { flow: "make-skill", run: "run-000010" })).toMatchObject({ revision: 3 });
    const ref = await e.plan("skill.give", { skill: "posture", agent: "main" });
    expect(ref.card.already).toBeUndefined();
    expect((await e.run(ref.planId, { agree: true, wait: true })).state).toBe("ok");
    expect((await e.plan("skill.give", { skill: "posture", agent: "main" })).card.already).toBe(true);
    writeFileSync(join(from, "references", "how.md"), "Two.\n");
    expect(store.keepSkill(from, { flow: "make-skill", run: "run-000011" })).toMatchObject({ revision: 4 });
    expect((await e.plan("skill.give", { skill: "posture", agent: "main" })).card.already).toBeUndefined();
    // going back: the earlier revision, named
    const back = await e.plan("skill.give", { skill: "posture", agent: "main", revision: "1" });
    await e.run(back.planId, { agree: true, wait: true });
    expect(readFileSync(join(target, "SKILL.md"), "utf8")).not.toContain("Second revision.");
    expect(store.readSkill("posture").given).toMatchObject([{ agent: "main", revision: 1 }]);
  });
});
