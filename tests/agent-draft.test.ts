// An agent made by talking (RFC 0062, alta-agent-draft-0.1): the draft's rules and the chart it makes; then, on the fake
// OpenClaw through the server's own code and a stand-in for its public skills, the conversation that opens, what the
// agent may name, what is refused, and the chart created and installed. In a temporary home with ALTA_SANDBOX=1.
import { fromShort } from "../core/charts/short";
import { execFile } from "node:child_process";
import { createServer, type Server } from "node:http";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { calls, launchServer, sandboxEnv, type Running } from "./helpers/server";
import { chartFiles, chartIdOf, draftProblems, scheduleOf, skillsWith, slugOf, sourcesProblems, tidied, type AgentDraft } from "../core/agents/draft";
import { draftReminder, isLong, keptText, missingDraft, openingContext } from "../core/agents/conversation";
import { closest } from "../core/agents/match";
import { goalChecked, SAME_ADDRESS } from "../core/sessions/goal";
import { MAX_SESSION_CONTEXT } from "../core/sessions/session";
import { checkChart } from "../core/charts/chart";
import { writeShape } from "./helpers/charts";

const ROOT = join(import.meta.dirname, "..");
const DRAFT = (): any => ({ name: "Guide spirituel", emoji: "🌙", role: "Accompagner une pratique de méditation", how: "Calme et chaleureux." });
const none = { agents: new Set<string>(), skills: new Set<string>() };
const known = { agents: new Set(["spirit-guide"]), skills: new Set(["spirit-guide/yoga", "@a/yoga"]) };

describe("the draft", () => {
  it("asks for a name, a role and how; the rest may be missing", () => {
    expect(draftProblems(DRAFT(), none)).toEqual([]);
    expect(draftProblems({}, none).map(p => p.split(":")[0])).toEqual(["name", "role", "how"]);
    expect(draftProblems([], none)).toHaveLength(1);
  });
  it("names only what Alta listed", () => {
    expect(draftProblems({ ...DRAFT(), from: "zen-master" }, known)[0]).toMatch(/^from: "zen-master" is not an agent of the list/);
    expect(draftProblems({ ...DRAFT(), skills: ["spirit-guide/yoga", "spirit-guide/zen"] }, known)).toHaveLength(1);
    expect(draftProblems({ ...DRAFT(), can: ["shell"], model: "x" }, known).map(p => p.split(":")[0])).toEqual(["model", "can"]);
    expect(draftProblems({ ...DRAFT(), skills: ["spirit-guide/yoga", "@a/yoga"] }, known)[0]).toMatch(/there twice/);
  });
  it("a task says what and when; no hour is made up", () => {
    const at = (t: any) => draftProblems({ ...DRAFT(), tasks: [t] }, none);
    expect(at({ title: "Matin", at: "07:00", do: "Propose." })).toEqual([]);
    expect(at({ title: "Matin", do: "Propose." })[0]).toMatch(/^tasks\[0\]\.at/);
    expect(at({ title: "Matin", at: "7h", days: ["lundi"], do: "Propose." })).toHaveLength(2);
    expect(scheduleOf({ title: "", do: "", at: "07:00" })).toEqual({ daily: "07:00" });
    expect(scheduleOf({ title: "", do: "", at: "18:05", days: ["sunday", "wednesday"] })).toEqual({ cron: "5 18 * * 0,3" });
  });
  it("a field left blank is one left out", () => {
    expect(tidied({ ...DRAFT(), from: "", search: " ", tasks: [], can: [], deliver: "channel", skills: ["a", { from: "sources", subject: "x", person: "", purpose: "y" }] }))
      .toEqual({ ...DRAFT(), skills: ["a", { from: "sources", subject: "x", purpose: "y" }] });
    expect(tidied({ ...DRAFT(), name: "" })).not.toHaveProperty("name");
    expect(tidied("x")).toBe("x");
  });
  it("what is added goes with the skills of the agent it starts from, but those left out", () => {
    const base = ["spirit-guide/yoga", "spirit-guide/meditation"], made = { from: "sources" as const, subject: "Meditation", purpose: "guider" };
    expect(skillsWith({ ...DRAFT(), skills: [made, "@a/yoga"] }, base)).toEqual(["spirit-guide/meditation", made, "@a/yoga"]);
    expect(skillsWith({ ...DRAFT(), without: ["spirit-guide/yoga"] }, base)).toEqual(["spirit-guide/meditation"]);
    expect(draftProblems({ ...DRAFT(), from: "spirit-guide", without: ["spirit-guide/yoga"] }, known)).toEqual([]);
    expect(draftProblems({ ...DRAFT(), without: ["spirit-guide/yoga"] }, known)[0]).toMatch(/^without/);
  });
  it("ids come from the name, and none is taken twice", () => {
    expect(slugOf("Écouté & Relu !")).toBe("ecoute-relu");
    expect(chartIdOf("Guide spirituel", id => id === "guide-spirituel")).toBe("guide-spirituel-2");
    expect(chartIdOf("瑜伽", () => false)).toBe("agent-1");
  });
  it("where the books are: files sent, a folder, titles", () => {
    expect(sourcesProblems({ copies: ["/x/a.pdf"], folder: "~/Livres", books: "Titre, auteur" })).toEqual([]);
    expect(sourcesProblems({ folder: "Livres" })).toHaveLength(1);
    expect(sourcesProblems({ copies: ["a.pdf"], links: [] })).toHaveLength(2);
  });
});

describe("the chart it makes", () => {
  const make = (d: AgentDraft) => {
    const files = chartFiles(d, { id: "guide-spirituel", material: { skills: { "spirit-guide/yoga": { files: [{ path: "SKILL.md", content: "---\nname: yoga\ndescription: Short yoga sequences.\n---\n\n# Yoga\n" }] } } } });
    const chart = JSON.parse(files.find(f => f.path === "chart.json")!.content);
    return { files, chart, problems: checkChart(chart, { files: Object.fromEntries(files.map(f => [f.path, { size: f.content.length, text: f.content }])), folder: "guide-spirituel" } as never) };
  };
  it("passes the check of any chart, whatever the draft holds", () => {
    const tasks = [{ title: "Matin", at: "07:00", do: "Propose une méditation." }, { title: "Semaine", at: "18:00", days: ["sunday" as const], do: "Fais le point." }];
    const skills = ["spirit-guide/yoga", { name: "Respiration", about: "Quand: \"stress\"", text: "Lentement." }, { from: "sources" as const, subject: "Méditation", person: "Joe Dispenza", purpose: "guider" }];
    for (const d of [DRAFT(), { ...DRAFT(), tasks }, { ...DRAFT(), tasks, deliver: "alta" }, { ...DRAFT(), skills }, { ...DRAFT(), tasks, skills, can: ["web", "files"], deliver: "channel" }] as AgentDraft[]) expect(make(d).problems).toEqual([]);
  });
  it("answers in the language it is written to in, whatever the machine's", () => {
    const soul = make(DRAFT()).files.find(f => f.path.endsWith("/SOUL.md"))!.content;
    expect(soul).toContain("Answer in the language you are written to in.");
    expect(soul).not.toContain("{{language}}");
  });
  it("never announces what it opens before it answers", () => {
    expect(make(DRAFT()).files.find(f => f.path.endsWith("/AGENTS.md"))!.content).toContain("Never announce the files, the skills or the tools you open");
  });
  it("no task, no channel; a skill still to be made is left out; nothing it was not given is allowed", () => {
    const { chart } = make({ ...DRAFT(), skills: [{ from: "sources", subject: "Méditation", person: "Joe Dispenza", purpose: "guider" }] });
    expect(chart).not.toHaveProperty("automations");
    expect(chart).not.toHaveProperty("plugins");
    expect(chart.needs).toBeUndefined();   // the model it thinks with is always asked
    const { allow, deny } = (fromShort(chart) as any).agents[0].permissions.tools;
    expect(allow).toEqual(["fs.read", "memory.use", "skills.read"]);
    expect(deny).toEqual(expect.arrayContaining(["fs.write", "fs.edit", "shell.run", "web.browse", "channel.send"]));
  });
});

it("the agent is told to ask one thing at a time, and never to propose an hour", () => {
  const c = openingContext({ language: "French", file: "/h/abcd1234.json" });
  for (const s of ["to /h/abcd1234.json", "one short question at a time", "Never propose an hour", "in French"]) expect(c).toContain(s);
});

describe("what the agent is told of a catalog", () => {
  const guide = { id: "spirit-guide", title: "Guide spirituel", summary: "Une pratique chaque matin.", also: "Spirit guide. A practice every morning." };
  const agents = [...Array.from({ length: 900 }, (_, i) => ({ id: `agent-number-${i}`, title: `Agent ${i} of the shop`, summary: `Sells things of kind ${i}. ${"word ".repeat(200)}` })), guide];
  const skills = [...Array.from({ length: 6000 }, (_, i) => ({ id: `agent-number-${i}/selling`, summary: `Selling ${i}, méditation. ${"word ".repeat(200)}` })), { id: "spirit-guide/yoga", summary: "Short yoga sequences." }];
  const told = (said: string, draft: AgentDraft | null = null) => draftReminder({ file: "/h/a.json", whole: "/h/a.kept.json", draft, said, agents, skills });
  it("the closest to the owner's words come first, in either language, and a common word counts for little", () => {
    expect(closest(agents, "Un guide pour ma vie spirituelle", 3)[0].id).toBe("spirit-guide");
    expect(closest(agents, "something SPIRITUAL of the shop", 3)[0].id).toBe("spirit-guide");
    expect(closest(skills, "du yoga le soir", 5).map(s => s.id)).toEqual(["spirit-guide/yoga"]);
    expect(closest(agents, "où ?", 3)).toEqual([]);
  });
  it("hundreds of agents and thousands of skills fit in the context a runtime takes, with the longest draft", () => {
    const long = { ...DRAFT(), how: "x".repeat(8000), skills: Array.from({ length: 16 }, (_, i) => ({ name: `Shop ${i}`, about: "méditation ".repeat(27), text: "y".repeat(40000) })), tasks: Array.from({ length: 12 }, (_, i) => ({ title: `T${i}`, at: "07:00", do: "z".repeat(1500) })) };
    expect(draftProblems(long, none)).toEqual([]);
    const words = "selling méditation agent number shop kind word";
    expect(openingContext({ language: "French", file: "/h/a.json" }).length).toBeLessThan(MAX_SESSION_CONTEXT);
    for (const c of [told(words), told("rien"), told(words, DRAFT()), told(words, long)]) expect(c.length).toBeLessThan(MAX_SESSION_CONTEXT);
    for (const c of [told("Oui."), told("Oui.", DRAFT()), goalChecked({ ok: true, answer: "x", draft: "/h/a.json", then: "y" })]) expect(c).toContain(SAME_ADDRESS);
    expect(told("un guide spirituel")).toContain("- spirit-guide: Guide spirituel. Une pratique chaque matin.");
    expect(told("rien")).toContain("agent-number-3 (Agent 3 of the shop)");
  });
  it("a long draft is given cut, with the file that holds all of it; a draft written from the cut one is refused", () => {
    const long = { ...DRAFT(), how: "x".repeat(7900) };
    expect(isLong(long)).toBe(true);
    const text = keptText(long, "/h/a.kept.json");
    expect(text).toContain("/h/a.kept.json");
    expect(draftProblems(JSON.parse(/\{.*\}/.exec(text)![0]), none)).toEqual([expect.stringMatching(/^how: a text that was cut/)]);
  });
});

it("an answer that leaves the owner with no draft is given back, one that asks is not", () => {
  const file = "/h/a.json";
  expect(missingDraft({ file, draft: null, answer: "Voici ce que je propose, en quelques mots, pour ce guide." })).toContain("/h/a.json was not written");
  expect(missingDraft({ file, draft: DRAFT(), answer: "Un instant" })).toContain("was not written");
  expect(missingDraft({ file, draft: DRAFT(), answer: "Faut-il qu'il fasse quelque chose de lui-même, régulièrement ?" })).toBeUndefined();
});

describe("on the fake runtime", () => {
  let hub: Server, srv: Running, home: string, env: Record<string, string>, id: string, session: string;
  const skill = (name: string) => `---\nname: ${name}\ndescription: What ${name} is.\n---\n\n# ${name}\n`;
  const call = async (method: string, path: string, body?: unknown) => {
    const r = await fetch(srv.base + path, { method, headers: { "X-Alta-Token": "test-token", ...(body ? { Origin: srv.base, "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, body: await r.json() as any };
  };
  /** What an expression says in a process of its own, on the same home as the server; `D`: the drafts. */
  const beside = (expression: string) => new Promise<string>((done, fail) => {
    const code = `const D = await import(${JSON.stringify(join(ROOT, "server/agents/drafts.mjs"))}); console.log(${expression}); process.exit(0)`;
    execFile(process.execPath, ["--input-type=module", "-e", code], { env: { ...process.env, ...env } }, (e, out, err) => (e ? fail(new Error(err)) : done(out)));
  });
  /** The agent writes its draft; what it is told once Alta has checked it (`checked`, on the same home as the server). */
  const wrote = (d: unknown) => {
    const dir = join(home, ".local/share/alta/agent-drafts");
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, `${id}.json`), typeof d === "string" ? d : JSON.stringify(d));
    return beside(`await D.checked(${JSON.stringify(session)}) ?? "nothing"`);
  };

  beforeAll(async () => {
    hub = createServer((q, r) => {
      const u = new URL(q.url!, "http://x"), slug = u.pathname.split("/")[4];
      if (u.searchParams.get("owner") !== "ann") { r.statusCode = 404; return r.end(); }
      r.end(skill(slug === "swapped" ? "other" : slug));
    });
    await new Promise<void>(ok => hub.listen(0, "127.0.0.1", ok));
    const files = (slug: string, more: any[] = []) => [{ path: "SKILL.md", sha256: createHash("sha256").update(skill(slug)).digest("hex") }, ...more];
    env = sandboxEnv(undefined, { ALTA_CLAWHUB: `http://127.0.0.1:${(hub.address() as any).port}`, FAKE_OPENCLAW_HUB: JSON.stringify({
      breath: { files: files("breath"), decision: "pass", status: "clean" }, scripted: { files: files("scripted", [{ path: "run.sh", sha256: "0" }]), decision: "pass", status: "clean" },
      doubtful: { files: files("doubtful"), decision: "fail", status: "suspicious" }, swapped: { files: files("swapped"), decision: "pass", status: "clean" } }) });
    home = realpathSync(env.ALTA_USER_HOME);
    mkdirSync(join(home, ".config/alta"), { recursive: true });
    // A catalog as large as a real machine's: 80 agents ready to use, each with 7 skills.
    for (let i = 0; i < 80; i++) {
      const dir = join(home, ".local/share/alta/charts/local", `many-${i}`), slugs = Array.from({ length: 7 }, (_, n) => `know-${i}-${n}`);
      for (const n of slugs) { const at = join(dir, "plugins/own/skills", n); mkdirSync(at, { recursive: true }); writeFileSync(join(at, "SKILL.md"), `---\nname: ${n}\ndescription: ${"Knows a trade in detail. ".repeat(8)}\n---\n\n# ${n}\n`); }
      writeShape(dir, { id: `many-${i}`, version: "0.1.0", kind: "agent", title: { en: `Trade ${i}`, fr: `Métier ${i}` }, summary: { en: "Does a trade. ".repeat(20), fr: "Fait un métier. ".repeat(20) }, author: "shop", agents: [{ id: `many-${i}`, skills: slugs }], skills: slugs.map(n => ({ slug: n, path: `skills/${n}` })) });
    }
    writeFileSync(join(home, ".config/alta/system.toml"), `target = "m-test01"\nlanguage = "French"\n`);
    srv = await launchServer(["--allow-ask", "--allow-install", "--allow-setup"], { env, home });
    const r = await call("POST", "/api/agents/drafts", { space: "default" });
    expect(r.status).toBe(201);
    ({ id, session } = r.body);
    // Once the agent has asked its first question: the server looks for a draft at the end of each of its turns.
    for (const end = Date.now() + 30000; (await call("GET", `/api/sessions/${encodeURIComponent(session)}`)).body.session.state;) {
      if (Date.now() > end) throw new Error("the opening turn did not end");
      await new Promise(x => setTimeout(x, 50));
    }
  }, 60000);
  afterAll(async () => { await srv?.stop(); hub?.close(); });

  it("opens a conversation in which the agent speaks first", async () => {
    const d = (await call("GET", `/api/agents/drafts/${id}`)).body;
    expect(d).toMatchObject({ id, space: "default", state: "talking", draft: null, skills: [] });
    const s = await call("GET", `/api/sessions/${encodeURIComponent(d.session)}`);
    expect(s.body.session.title).toBe("Créer un agent");
    expect(s.body.items.map((i: any) => i.kind)).not.toContain("owner");
    expect(d).not.toHaveProperty("silent");
    expect(d.looked[0].n).toBeGreaterThan(80);
  });

  it("refuses a name that does not exist, and shows where a file stops being JSON", async () => {
    expect((await call("GET", `/api/agents/drafts/${id}`)).body.looked).toMatchObject([{ what: "agents" }]);
    expect(await wrote({ ...DRAFT(), from: "zen-master" })).toMatch(/^Your draft is NOT kept[^]*from: "zen-master" is not an agent of the list/);
    expect(await wrote('{\n "name": "Guide"\n "role": "x"\n}')).toMatch(/NOT kept[^]*not JSON[^]*It stops here:\n "name": "Guide"\n/);
    expect(await wrote({ ...DRAFT(), skills: ["@ann/breath"] })).toContain("is not a skill Alta listed");
    expect((await call("GET", `/api/agents/drafts/${id}`)).body.draft).toBeNull();
  });

  it("words to search: only the public skills that are text, found clean, and the very file that was checked", async () => {
    const f = await wrote({ ...DRAFT(), search: "breath" });
    expect(f).toMatch(/^Your draft is kept[^]*1 can be added[^]*- @ann\/breath, version/);
    expect(await wrote({ ...DRAFT(), search: "yoga" })).toMatch(/Alta has these already, for "yoga":\n- spirit-guide\/yoga: /);
  });

  // Each reading starts a program of its own: one test per word, so that a slow machine has its time for each.
  for (const [search, said] of [["scripted", "nothing that can be added. 1 more set aside"], ["doubtful", "nothing that can be added"], ["swapped", "nothing that can be added"], ["nothing-here", "nothing that can be added"]])
    it(`words to search: "${search}" gives nothing to add`, async () => expect(await wrote({ ...DRAFT(), search })).toContain(said));

  it("a skill that was not listed is refused, and the draft keeps no words to search", async () => {
    expect(await wrote({ ...DRAFT(), skills: ["@ann/scripted"] })).toContain("is not a skill Alta listed");
    expect((await call("GET", `/api/agents/drafts/${id}`)).body.draft).not.toHaveProperty("search");
  });

  it("kept after the agent's answer, the page reads it in words; the books of a skill to make are said beside it", async () => {
    const file = join(home, ".local/share/alta/agent-drafts", `${id}.json`);
    writeFileSync(file, JSON.stringify({ ...DRAFT(), from: "spirit-guide", skills: ["spirit-guide/yoga", "@ann/breath", { from: "sources", subject: "Méditation", person: "Joe Dispenza", purpose: "guider des méditations" }] }));
    expect((await call("POST", `/api/sessions/${encodeURIComponent(session)}/send`, { text: "Oui." })).status).toBe(202);
    for (const end = Date.now() + 15000; existsSync(file) && Date.now() < end;) await new Promise(x => setTimeout(x, 100));
    const d = (await call("GET", `/api/agents/drafts/${id}`)).body;
    expect(d).toMatchObject({ state: "ready", draft: { name: "Guide spirituel", from: { id: "spirit-guide" } } });
    expect(d.skills.slice(-3).map((s: any) => s.origin)).toEqual(["alta", "public", "sources"]);
    expect((await call("GET", "/api/agents/drafts?space=default")).body.drafts).toMatchObject([{ id, name: "Guide spirituel" }]);
    const books = join(home, "Livres"); mkdirSync(books);
    const at = `/api/agents/drafts/${id}/sources`;
    expect((await call("POST", at, { subject: "Méditation", folder: "~/Livres" })).body.skills.at(-1).sources).toMatchObject({ folder: books });
    expect((await call("POST", at, { subject: "Méditation", folder: "~/Absent" })).body.reason).toBe("NoFolder");
    expect((await call("POST", at, { subject: "Someone", folder: "~/Livres" })).status).toBe(400);
  });

  it("an install refused leaves nothing of the chart: the next one holds what the draft says then", async () => {
    const own = join(home, ".local/share/alta/charts/local/guide-spirituel");
    expect(await beside(`await D.create(${JSON.stringify(id)}, { space: "no-such-space" }).then(() => "made", e => "refused")`)).toBe("refused\n");
    expect(existsSync(own)).toBe(false);
    const d = (await call("GET", `/api/agents/drafts/${id}`)).body;
    expect(d).toMatchObject({ state: "ready", error: expect.any(String) });
    expect(d).not.toHaveProperty("chart");
  });

  it("the button makes a chart of the owner's own and installs it", async () => {
    const r = await call("POST", `/api/agents/drafts/${id}/create`, {});
    expect(r.body).toMatchObject({ chart: "guide-spirituel", state: "creating" });
    let d: any;
    for (const end = Date.now() + 40000; Date.now() < end; await new Promise(x => setTimeout(x, 300))) { d = (await call("GET", `/api/agents/drafts/${id}`)).body; if (d.state !== "creating") break; }
    const own = join(home, ".local/share/alta/charts/local/guide-spirituel");
    expect(existsSync(join(own, "plugins/skills/skills/breath/SKILL.md"))).toBe(true);
    expect(readFileSync(join(own, "agents/base-SOUL.md"), "utf8")).toContain("spirit guide");
    expect(d).toMatchObject({ chart: "guide-spirituel", state: "created" });
    // The pages the owner opens next say that it is there.
    const seen = JSON.stringify((await call("GET", "/api/system")).body, null, 1);
    expect(seen).toContain("guide-spirituel");
    expect(seen).not.toMatch(/ObjectMissing[^}]*guide-spirituel|guide-spirituel[^}]*ObjectMissing/);
    expect(calls(home).some(c => c.bin === "openclaw" && c.argv.join(" ").includes("guide-spirituel"))).toBe(true);
    expect(await wrote(DRAFT())).toBe("nothing\n");
  }, 60000);

  it("a draft dropped while its agent is being installed: the install ends, and the server goes on", async () => {
    const at = join(home, ".local/state/alta/agent-drafts/dropped1.json");
    writeFileSync(at, JSON.stringify({ id: "dropped1", space: "default", at: "2026-12-25T00:00:00Z", session: "s", state: "ready", draft: { ...DRAFT(), name: "Short lived", skills: [] }, looked: [], read: {} }));
    const { body } = await call("POST", "/api/agents/drafts/dropped1/create", {});
    expect(body).toMatchObject({ state: "creating" });
    expect((await call("POST", "/api/agents/drafts/dropped1/drop", {})).status).toBe(200);
    const added = () => calls(home).some(c => c.bin === "openclaw" && c.argv[0] === "agents" && c.argv[1] === "add" && c.argv[2] === body.chart);
    for (const end = Date.now() + 40000; Date.now() < end && !added();) await new Promise(x => setTimeout(x, 300));
    expect(added()).toBe(true);
    for (const end = Date.now() + 25000; Date.now() < end && srv.proc.exitCode === null;) await new Promise(x => setTimeout(x, 300));
    expect(srv.proc.exitCode).toBeNull();
    expect(existsSync(at)).toBe(false);
  }, 90000);

  it("an install the server did not end, stopped meanwhile: its page finishes it, the draft does not wait for ever", async () => {
    writeFileSync(join(home, ".local/state/alta/agent-drafts/halfway1.json"), JSON.stringify({ id: "halfway1", space: "default", at: "2026-12-25T00:00:00Z", session: "s2", state: "creating", chart: "halfway", draft: { ...DRAFT(), name: "Halfway", skills: [] }, looked: [], read: {} }));
    expect((await call("GET", "/api/agents/drafts/halfway1")).body).toMatchObject({ state: "stopped", chart: "halfway", error: expect.any(String) });
  });

  it("without the right to talk or to install, nothing starts", async () => {
    const e = sandboxEnv(), s = await launchServer([], { env: e });
    try {
      const r = await fetch(`${s.base}/api/agents/drafts`, { method: "POST", headers: { "X-Alta-Token": "test-token", Origin: s.base, "Content-Type": "application/json" }, body: "{}" });
      expect(r.status).toBe(403);
    } finally { await s.stop(); }
  });
});
