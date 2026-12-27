// `alta flow` (tools/cli/src/flow.ts): the flows of a machine and their runs, through its server's flows API
// (alta-flow-0.1 §12). A sandboxed server with --allow-flows, a temporary flows home holding the example
// translate-review, the fake `claude` of tests/fakes/flow-agent as every agent, the local engine. A real run is started
// with a file sent from this side, followed, answered step by step until it is done; then a run is cancelled.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, ROOT, sandboxEnv, type Running } from "./helpers/server";
import { main, EXIT } from "../tools/cli/src/world/cli";

const EXAMPLE = join(ROOT, "examples/flow/translate-review");
const FAKE_CLAUDE = join(ROOT, "tests/fakes/flow-agent/claude");

let srv: Running;
let home = "";
let work = "";
const token = process.env.ALTA_TOKEN;

async function alta(...argv: string[]) {
  const out: string[] = [], err: string[] = [];
  const code = await main([...argv, "--server", srv.base], { out: s => out.push(s), err: s => err.push(s), cwd: work });
  return { code, out: out.join("\n"), err: err.join("\n") };
}

beforeAll(async () => {
  home = mkdtempSync(join(tmpdir(), "alta-cli-flow-"));
  work = join(home, "work");
  const env = sandboxEnv(home, { ALTA_FLOWS_HOME: join(home, "flows"), ALTA_FLOW_AGENTS: "claude", ALTA_FLOW_CLAUDE: FAKE_CLAUDE, INNGEST_BASE_URL: "http://127.0.0.1:9" });
  const r = spawnSync(process.execPath, [join(ROOT, "server/flows/cli.mjs"), "add", EXAMPLE], { env: { ...process.env, ...env }, encoding: "utf8" });
  expect(r.status).toBe(0);
  // A flow whose script step uses a service with a secret that is not set on the machine.
  const voiced = join(home, "voiced");
  mkdirSync(join(voiced, "scripts"), { recursive: true });
  writeFileSync(join(voiced, "scripts/say.mjs"), "process.stdout.write('{\"note\":\"said\"}');\n");
  writeFileSync(join(voiced, "flow.json"), JSON.stringify({
    schema: "alta.flow/0.1", id: "voiced", version: "0.1.0", title: { en: "Voiced", fr: "Voix" }, inputs: {},
    services: [{ id: "voice", title: { en: "Voice" }, hosts: ["api.example.com"], data: ["prompts"], secret: "FLOWTEST_CLI_KEY" }],
    steps: [{ id: "say", title: { en: "Say" }, by: "script", run: "scripts/say.mjs", service: "voice", timeout: "1m" }],
  }));
  for (const verb of ["add", "approve"]) {
    const v = spawnSync(process.execPath, [join(ROOT, "server/flows/cli.mjs"), verb, verb === "add" ? voiced : "voiced"], { env: { ...process.env, ...env }, encoding: "utf8" });
    expect(v.status).toBe(0);
  }
  // A flow of the space essai, as an install in that space adds it: its key is essai--hello (RFC 0020 §7).
  const hello = join(home, "flows/spaces/essai/hello");
  mkdirSync(join(hello, "scripts"), { recursive: true });
  writeFileSync(join(hello, "scripts/hi.mjs"), "process.stdout.write('{\"note\":\"hi\"}');\n");
  writeFileSync(join(hello, "flow.json"), JSON.stringify({
    schema: "alta.flow/0.1", id: "hello", version: "0.1.0", title: { en: "Hello", fr: "Bonjour" }, inputs: {},
    steps: [{ id: "hi", title: { en: "Say hi" }, by: "script", run: "scripts/hi.mjs", timeout: "1m" }],
  }));
  spawnSync("mkdir", ["-p", work]);
  writeFileSync(join(work, "notes.md"), "# Notes\none two three four\n");
  process.env.ALTA_TOKEN = "test-token";
  srv = await launchServer(["--allow-flows"], { env, home });
}, 20000);
afterAll(async () => {
  await srv?.stop();
  if (token === undefined) delete process.env.ALTA_TOKEN; else process.env.ALTA_TOKEN = token;
  rmSync(home, { recursive: true, force: true });
});

describe("alta flow: reading", () => {
  it("lists the flows of the machine and its engines", async () => {
    const r = await alta("flow", "list");
    expect(r.code).toBe(EXIT.ok);
    expect(r.out).toMatch(/^FLOW +SPACE +VERSION +STEPS +RUNS +STATE$/m);
    expect(r.out).toMatch(/^translate-review +- +0\.1\.0 +5 +0 +5 file\(s\) to approve: alta flow approve translate-review +Translate a text and review it$/m);
    // A flow of a space: its key, the one to type, and its space; the hint names the key.
    expect(r.out).toMatch(/^essai--hello +essai +0\.1\.0 +1 +0 +2 file\(s\) to approve: alta flow approve essai--hello +Hello$/m);
    expect(r.out).toContain("engines: local (default), inngest (not available)");
    const j = JSON.parse((await alta("flow", "list", "--json")).out);
    expect(j.flows.map((f: any) => [f.key ?? f.id, f.space])).toEqual([["essai--hello", "essai"], ["translate-review", undefined], ["voiced", undefined]]);
  });

  it("shows one flow: its inputs, its steps and how to start it", async () => {
    const r = await alta("flow", "show", "translate-review");
    expect(r.code).toBe(EXIT.ok);
    expect(r.out).toMatch(/^ {2}source +file +required +The text \(a local path\)$/m);
    expect(r.out).toMatch(/^ {2}languages +choices +required +Languages \(ids, a,b\) +one of en, nl$/m);
    expect(r.out).toMatch(/^ {2}glossary +text +optional/m);
    expect(r.out).toMatch(/^ {2}approve +human +Approve the translations +ask review \(the reviewer\) · each languages · after check$/m);
    expect(r.out).toContain("approve  5 file(s) changed since they were approved: briefs/check.md, briefs/translate.md, flow.json, scripts/bundle.mjs, scripts/measure.mjs (alta flow approve translate-review)");
    expect(r.out).not.toContain("start a run:");
    const nope = await alta("flow", "show", "nothing-here");
    expect(nope.code).toBe(EXIT.problems);
    expect(nope.err).toContain("nothing-here: not a flow of this machine (alta flow list)");
  });

  it("names a flow of a space by its key, or by its id with --space; every hint it prints is a command that works", async () => {
    const byKey = await alta("flow", "show", "essai--hello");
    expect(byKey.code).toBe(EXIT.ok);
    expect(byKey.out).toMatch(/^essai--hello 0\.1\.0 +Hello +\(space essai\)$/m);
    expect(byKey.out).toContain("(alta flow approve essai--hello)");
    expect((await alta("flow", "show", "hello", "--space", "essai")).out).toBe(byKey.out);
    expect((await alta("flow", "show", "hello")).err).toContain("hello: not a flow of this machine (alta flow list)");
    // The hint of the approval works as printed; then show offers a start that works as printed, and its runs.
    expect((await alta("flow", "approve", "essai--hello", "--yes")).code).toBe(EXIT.ok);
    const ready = await alta("flow", "show", "hello", "--space", "essai");
    const hint = /start a run: (alta flow start \S+)$/m.exec(ready.out)?.[1];
    expect(hint).toBe("alta flow start essai--hello");
    const started = await alta(...hint!.split(" ").slice(1));
    expect(started.code, started.err).toBe(EXIT.ok);
    expect(started.out).toMatch(/^started \S+ +essai--hello 0\.1\.0/m);
    const again = await alta("flow", "start", "hello", "--space", "essai");
    expect(again.code, again.err).toBe(EXIT.ok);
    const runs = await alta("flow", "runs", "hello", "--space", "essai");
    // The two names list the same runs. The runs move while they are read (running, then done): their ids are compared, not their state.
    const listed = (out: string) => out.split("\n").filter(l => /^\S+ +essai--hello /.test(l)).map(l => l.split(/\s+/)[0]);
    expect(listed(runs.out)).toHaveLength(2);
    expect(listed((await alta("flow", "runs", "essai--hello")).out)).toEqual(listed(runs.out));
    expect((await alta("flow", "runs", "translate-review")).out).not.toContain("essai--hello");
    // --space with a key, with a run, or with a word that is not a space id: refused.
    for (const argv of [["flow", "show", "essai--hello", "--space", "essai"], ["flow", "list", "--space", "essai"], ["flow", "show", "hello", "--space", "Not A Space"]])
      expect((await alta(...argv)).code, argv.join(" ")).toBe(EXIT.usage);
  });

  it("refuses bad usage with exit 2", async () => {
    for (const argv of [["flow"], ["flow", "fly"], ["flow", "show"], ["flow", "status", "NOT A RUN"], ["flow", "start", "translate-review", "--engine", "moon"], ["flow", "list", "--watch"], ["flow", "runs", "--yes"]]) {
      expect((await alta(...argv)).code, argv.join(" ")).toBe(EXIT.usage);
    }
  });
});

describe("alta flow approve, then a run from start to done", () => {
  let run = "";

  it("refuses to start a flow whose files are not approved, and says how", async () => {
    const r = await alta("flow", "start", "translate-review", "source=./notes.md", "languages=en");
    expect(r.code).toBe(EXIT.problems);
    expect(r.err).toBe("not started: 5 file(s) of translate-review changed since they were approved: briefs/check.md, briefs/translate.md, flow.json, scripts/bundle.mjs, scripts/measure.mjs\nsee them, then approve them: alta flow approve translate-review");
  });

  it("approve shows the files and their sha256, changes nothing; --yes approves exactly those", async () => {
    const r = await alta("flow", "approve", "translate-review");
    expect(r.code).toBe(EXIT.ok);
    expect(r.out).toMatch(/^changed {3}scripts\/measure\.mjs {2}[0-9a-f]{64}$/m);
    expect(r.out).toContain("5 file(s) changed since they were approved. Read them, then approve these exact files: alta flow approve translate-review --yes");
    expect((await alta("flow", "list")).out).toMatch(/file\(s\) to approve/);
    const y = await alta("flow", "approve", "translate-review", "--yes");
    expect(y.code).toBe(EXIT.ok);
    expect(y.out).toBe("approved 5 file(s) of translate-review as shown");
    expect((await alta("flow", "approve", "translate-review")).out).toMatch(/^approved {2}scripts\/measure\.mjs {2}[0-9a-f]{64}$[\s\S]*nothing to approve$/m);
    expect((await alta("flow", "list")).out).toMatch(/^translate-review +- +0\.1\.0 +5 +0 +ready +Translate a text and review it$/m);
    expect((await alta("flow", "show", "translate-review")).out).toContain("start a run: alta flow start translate-review source=./file languages=en,nl");
  });

  it("prints each problem the server finds in the inputs, and starts nothing", async () => {
    const u = await alta("flow", "start", "translate-review", "colour=red");
    expect(u.code).toBe(EXIT.usage);
    expect(u.err).toContain("colour: not an input of translate-review (its inputs: source, languages, glossary");
    expect((await alta("flow", "start", "translate-review", "source=./missing.md", "languages=en")).err).toContain("missing.md: no such file");
    const r = await alta("flow", "start", "translate-review", "source=./notes.md", "languages=fr");
    expect(r.code).toBe(EXIT.problems);
    expect(r.err).toMatch(/^not started:\n {2}languages: /);
    expect((await alta("flow", "runs", "translate-review")).out).toBe("no run of translate-review yet: alta flow start translate-review");
  });

  it("starts a run: the local file is sent to the server, the run gets the server's copy", async () => {
    const uploads = join(home, "flows", "uploads");
    const before = existsSync(uploads) ? readdirSync(uploads) : [];
    const r = await alta("flow", "start", "translate-review", "source=./notes.md", "languages=en,nl", "--title", "Release notes", "--engine", "local");
    expect(r.err).toBe("");
    expect(r.code).toBe(EXIT.ok);
    const m = /^started (\S+) {2}"Release notes" {2}translate-review 0\.1\.0 {2}on the local engine/.exec(r.out);
    expect(m).not.toBeNull();
    run = m![1];
    expect(r.out).toContain(`follow it: alta flow status ${run} --watch`);
    // The upload is removed once copied into the run.
    expect(readdirSync(uploads)).toEqual(before);
  });

  it("follows it until it asks a person, with the exact command that answers", async () => {
    const r = await alta("flow", "status", run, "--watch");
    expect(r.code).toBe(EXIT.ok);
    const last = r.out.split("\n\n").at(-1)!;
    expect(last).toMatch(new RegExp(`^${run} {2}"Release notes" {2}translate-review 0\\.1\\.0 {2}asking {2}\\(engine local, \\d+/8 done\\)`));
    expect(last).toMatch(/^ {2}✓ measure +Count the words/m);
    expect(last).toMatch(/^ {2}\? approve@en +Approve the translations$/m);
    expect(last).toContain(`      asks review of the reviewer: alta flow answer ${run} approve@en yes   (or: no "<what to change>")`);
    expect(last).toMatch(/^ {2}files: .*inputs\/source\/notes\.md/m);
    const runs = await alta("flow", "runs", "translate-review");
    expect(runs.out).toMatch(new RegExp(`^${run} +translate-review +asking +local +\\d/8 +2 +\\d{4}-\\d\\d-\\d\\d \\d\\d:\\d\\d {2}"Release notes"$`, "m"));
    const listed = await alta("flow", "list");
    expect(listed.out).toContain(`  ${run}  approve@en  Approve the translations (review, asked of the reviewer)  alta flow status ${run}`);
  }, 30000);

  it("answers: a no needs a comment; a step that does not wait is refused; yes moves the run on", async () => {
    expect((await alta("flow", "answer", run, "approve@en", "no")).code).toBe(EXIT.usage);
    const notWaiting = await alta("flow", "answer", run, "measure", "yes");
    expect(notWaiting.code).toBe(EXIT.problems);
    expect(notWaiting.err).toContain("measure is done, not waiting for an answer");
    // Who answers is the server's to say (the command line), never an option.
    expect((await alta("flow", "answer", run, "approve@en", "yes", "--by", "Claire")).code).toBe(EXIT.usage);
    const a = await alta("flow", "answer", run, "approve@en", "yes");
    expect(a.err).toBe("");
    expect(a.out).toMatch(/^approve@en: answer taken; the run is asking/);
    const b = await alta("flow", "answer", run, "approve@nl", "yes", "--json");
    expect(JSON.parse(b.out).run.id).toBe(run);
    const kept = JSON.parse((await alta("flow", "status", run, "--json")).out).run.steps;
    expect(kept["approve@en"].by).toBe("cli");
    const done = await alta("flow", "status", run, "--watch");
    expect(done.code).toBe(EXIT.ok);
    expect(done.out.split("\n\n").at(-1)).toMatch(new RegExp(`^${run} .* done {2}\\(engine local, 8/8 done\\)`));
    expect(done.out).toMatch(/✓ bundle/);
    const j = JSON.parse((await alta("flow", "status", run, "--json")).out);
    expect(j.run.state).toBe("done");
  }, 30000);

  it("cancels a run; --watch then exits 1; a second cancel is refused", async () => {
    const s = await alta("flow", "start", "translate-review", "source=./notes.md", "languages=en", "--json");
    const id = JSON.parse(s.out).run.id;
    const c = await alta("flow", "cancel", id);
    expect(c.code).toBe(EXIT.ok);
    expect(c.out).toMatch(new RegExp(`^cancelled ${id}`));
    expect((await alta("flow", "status", id, "--watch")).code).toBe(EXIT.problems);
    const again = await alta("flow", "cancel", id);
    expect(again.code).toBe(EXIT.problems);
    expect(again.err).toContain("not cancelled: the run is cancelled");
  }, 30000);
});

describe("alta flow: a secret the flow needs", () => {
  it("show says it is not set and where it goes; start refuses before anything starts, as the server does", async () => {
    const place = join(home, "flows", "secrets.env");
    const shown = await alta("flow", "show", "voiced");
    expect(shown.out).toContain(`secret   FLOWTEST_CLI_KEY (service voice): not set; add a line FLOWTEST_CLI_KEY=<value> to ${place} (mode 600)`);
    expect(shown.out).not.toContain("start a run:");
    const r = await alta("flow", "start", "voiced");
    expect(r.code).toBe(EXIT.problems);
    expect(r.err).toBe(`not started: voiced needs a secret that is not set on this machine:\n  FLOWTEST_CLI_KEY (service voice)\nadd one line NAME=value for each to ${place} (mode 600: chmod 600 <file>), then start again`);
    const api = await fetch(`${srv.base}/api/flows/voiced/runs`, { method: "POST", headers: { "X-Alta-Token": "test-token", Origin: srv.base, "Content-Type": "application/json" }, body: JSON.stringify({ inputs: {}, engine: "local" }) });
    expect(api.status).toBe(409);
    const b = await api.json();
    expect(b).toMatchObject({ error: "secret not set", secrets: [{ name: "FLOWTEST_CLI_KEY", service: "voice", set: false }], place });
    expect(JSON.stringify(b)).not.toContain("=abc");
    const detail = await (await fetch(`${srv.base}/api/flows/voiced`, { headers: { "X-Alta-Token": "test-token" } })).json();
    expect(detail.secrets).toEqual([{ name: "FLOWTEST_CLI_KEY", service: "voice", set: false }]);
    expect((await (await fetch(`${srv.base}/api/flows/runs?flow=voiced`, { headers: { "X-Alta-Token": "test-token" } })).json()).runs).toEqual([]);
  });
});

describe("alta flow without a server", () => {
  it("says no server answers", async () => {
    const out: string[] = [], err: string[] = [];
    const code = await main(["flow", "list", "--server", "http://127.0.0.1:9"], { out: s => out.push(s), err: s => err.push(s), cwd: work });
    expect(code).toBe(EXIT.problems);
    expect(err.join("\n")).toBe("no server answers at http://127.0.0.1:9: open the app that runs it, or pass --server");
  });
});
