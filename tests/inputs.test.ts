// alta.game/0.3: what a step asks (inputs), how answers become executor arguments (resolveArgs, paramProblems), the
// executor table and its new fields (core and server equal, coherent), and the check types declared for later files.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { inputProblems, paramProblems, resolveArgs, prefill, looksSecret, type Input } from "../core/runs/inputs";
import { EXECUTORS as CORE, executorTableProblems, runArgsProblems, type ExecutorInfo } from "../core/runs/executors";
import { checkGame, type Game, type Step } from "../core/quests/standard";
import { chartAt } from "./helpers/charts";

const { EXECUTORS: SERVER } = await import("../server/runs/registry.mjs" as any);
const { TABLE, runCheck } = await import("../server/checks/index.mjs" as any);

const L = (en: string) => ({ en, fr: en });
const text: Input = { id: "name", kind: "text", label: L("Name"), max: 10 };
const secret: Input = { id: "token", kind: "secret", label: L("Token") };

describe("the executor table (core and server)", () => {
  it("both lists hold the same rows, field by field (the server adds its file and lot; net, hosts and phases are the core's alone)", () => {
    const strip = ({ file, lot, ...rest }: any) => JSON.parse(JSON.stringify(rest));
    // `net` and `hosts` describe what an executor reaches for the locality floor of charts (core/charts/external.ts):
    // the server never reads them, so its table does not repeat them. `phases` the server reads from the core's table.
    const coreOnly = ({ net, hosts, phases, ...rest }: any) => JSON.parse(JSON.stringify(rest));
    expect(SERVER.map(strip)).toEqual(CORE.map(coreOnly));
    for (const e of SERVER) expect(e.file, e.id).toMatch(/^[a-z][a-z0-9-]*\.mjs$/);
  });
  it("declares every executor of the plan once", () => {
    const ids = CORE.map(e => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ["pkg.install", "runtime.config-set", "mac.open-pane", "app.open", "channel.connect", "channel.pair-approve", "connector.connect",
      "automation.run", "prefs.set", "backup.init", "backup.run", "backup.restore-test", "tablet.pair", "voice.hear", "voice.make", "voice.say",
      "memory.import", "runtime.read", "setup.alta-plan", "setup.alta-apply", "setup.alta-check", "workflow.install", "automation.enable",
      "automation.disable", "skill.install", "agent.render-main", "setup.other-signin", "setup.brew", "setup.base", "setup.alta-os", "setup.machine"]) expect(ids, id).toContain(id);
  });
  it("is coherent: card none only without writes, capture only with audio, page exactly with a secret argument", () => {
    expect(executorTableProblems()).toEqual([]);
    for (const e of CORE.filter(x => x.card === "none")) expect(e.writes, e.id).toBe(false);
  });
  it("refuses a row that breaks a promise", () => {
    const base: ExecutorInfo = { id: "x.y", cap: null, os: ["macos"], hosted: false, writes: false };
    const bad = (over: Partial<ExecutorInfo>) => executorTableProblems([{ ...base, ...over }]).join("\n");
    expect(bad({ card: "none", writes: true })).toMatch(/card "none" is only for an executor that writes nothing/);
    expect(bad({ capture: "audio" })).toMatch(/capture needs audio/);
    expect(bad({ capture: "audio", needs: ["audio"], hosted: true })).toMatch(/never hosted/);
    expect(bad({ args: { k: { kind: "secret" } } })).toMatch(/needs secret.via "page"/);
    expect(bad({ secret: { via: ["page"] } })).toMatch(/needs an argument of kind secret/);
    expect(bad({ hosted: true, needs: ["terminal"], secret: { via: ["terminal"] } })).toMatch(/hosted executor takes its secret in the page/);
    expect(bad({ installs: { pkg: "nope" } })).toMatch(/unknown package/);
    expect(bad({ installs: { pkgArg: "k" }, args: { k: { kind: "text" } } })).toMatch(/values are packages/);
    expect(bad({ args: { k: { kind: "text", pattern: "[a-z]+" } } })).toMatch(/anchored/);
    expect(executorTableProblems([base, base])).toContain("x.y: listed twice");
  });
});

describe("inputs: each kind's rules", () => {
  it("text: length, control characters, pattern", () => {
    expect(inputProblems(text, "Nova")).toEqual([]);
    expect(inputProblems(text, "")).toEqual(["name is required"]);
    expect(inputProblems({ ...text, required: false }, "")).toEqual([]);
    expect(inputProblems(text, "x".repeat(11))).toEqual(["name is longer than 10 characters"]);
    expect(inputProblems(text, "a\u0007b")[0]).toMatch(/control character/);
    expect(inputProblems({ ...text, pattern: "^[a-z]+$" }, "Nova")[0]).toMatch(/expected form/);
    expect(inputProblems({ id: "t", kind: "text", label: L("t") }, "x".repeat(201))[0]).toMatch(/200/);
  });
  it("text: values kept for something else (not), compared without case, said by the field's own sentence", () => {
    const kept: Input = { ...text, not: { values: ["alta", "altasystem"], why: L("Kept for Alta.") } } as Input;
    expect(inputProblems(kept, "nova")).toEqual([]);
    expect(inputProblems(kept, "alta")).toEqual(["name is kept for something else"]);
    expect(inputProblems(kept, "AltaSystem")).toEqual(["name is kept for something else"]);
    expect(inputProblems(kept, "altas")).toEqual([]);
    const step: Pick<Step, "run" | "inputs"> = { inputs: [{ id: "slug", kind: "text", label: L("s"), not: { values: ["alta"], why: L("no") } }], run: { do: "setup.alta-apply", args: { part: "agents", slug: { input: "slug" } } } };
    expect(resolveArgs(step, "macos", { slug: "alta" }).problems).toEqual(["slug is kept for something else"]);
    expect(resolveArgs(step, "macos", { slug: "nova" }).problems).toEqual([]);
  });
  it("choice, email, path, number, boolean", () => {
    const ch: Input = { id: "c", kind: "choice", label: L("c"), choices: [{ id: "a", label: L("A") }] };
    expect(inputProblems(ch, "a")).toEqual([]);
    expect(inputProblems(ch, "b")[0]).toMatch(/one of a/);
    const em: Input = { id: "e", kind: "email", label: L("e") };
    expect(inputProblems(em, "me@example.org")).toEqual([]);
    expect(inputProblems(em, "me@example")[0]).toMatch(/e-mail/);
    const pa: Input = { id: "p", kind: "path", label: L("p"), must: "dir" };
    expect(inputProblems(pa, "~/Notes")).toEqual([]);
    expect(inputProblems(pa, "/Volumes/Disk/x")).toEqual([]);
    expect(inputProblems(pa, "/etc/passwd")[0]).toMatch(/~\/ or \/Volumes/);
    expect(inputProblems(pa, "~/a/../../etc")[0]).toMatch(/\.\./);
    const nu: Input = { id: "n", kind: "number", label: L("n"), min: 1, max: 5 };
    expect(inputProblems(nu, 3)).toEqual([]);
    expect(inputProblems(nu, 9)[0]).toMatch(/at most 5/);
    expect(inputProblems(nu, Infinity)[0]).toMatch(/number/);
    const bo: Input = { id: "b", kind: "boolean", label: L("b") };
    expect(inputProblems(bo, false)).toEqual([]);
    expect(inputProblems(bo, "yes")[0]).toMatch(/true or false/);
  });
  it("secret: only its length; no problem message ever repeats a value", () => {
    expect(inputProblems(secret, "S3CR3T-123456")).toEqual([]);
    expect(inputProblems(secret, "x".repeat(4097))[0]).toMatch(/4096/);
    const value = "S3CR3T-value-never-echoed";
    for (const i of [text, secret, { ...text, pattern: "^[0-9]+$" } as Input, { id: "e", kind: "email", label: L("e") } as Input])
      expect(inputProblems(i, value).join(" ")).not.toContain(value);
  });
  it("prefill: from an answer, else the default, never for a secret", () => {
    expect(prefill({ ...text, from: "answers.core.name", default: "Ada" } as Input, { "core.name": "Nova" })).toBe("Nova");
    expect(prefill({ ...text, default: "Ada" } as Input, {})).toBe("Ada");
    expect(prefill(secret, { token: "x" })).toBeUndefined();
  });
  it("an answer is read under its whole key, as the save keeps it (a choice step's saves), or without the prefix", () => {
    expect(prefill({ ...text, from: "answers.core.name" } as Input, { "answers.core.name": "Nova" })).toBe("Nova");
    const step: Pick<Step, "run" | "inputs"> = { run: { do: "pkg.install", args: { pkg: { answer: "answers.core.pkg" } } } };
    expect(resolveArgs(step, "macos", {}, { "answers.core.pkg": "ollama" }).args).toEqual({ pkg: "ollama" });
    expect(resolveArgs(step, "macos", {}, { "core.pkg": "ollama" }).args).toEqual({ pkg: "ollama" });
  });
});

describe("short names kept for Alta System (not)", () => {
  // The engine's list (engine/scripts/install/alta-bootstrap RESERVED_SLUGS) is the one source: every text input that
  // feeds the engine's owner slug refuses exactly those names, before the run.
  const src = readFileSync(new URL("../engine/scripts/install/alta-bootstrap", import.meta.url), "utf8");
  const reserved = [...(src.match(/^RESERVED_SLUGS = \{([^}]*)\}/m)?.[1] ?? "").matchAll(/"([a-z0-9]+)"/g)].map(m => m[1]).sort();
  const files = ["../examples/quest-pack/alta-install.fragment.json"];
  const slugInputs = (doc: unknown) => {
    const out: Input[] = [];
    const walk = (x: any) => {
      if (!x || typeof x !== "object") return;
      if (Array.isArray(x)) { x.forEach(walk); return; }
      const a = x.run?.args;
      if (typeof x.run?.do === "string" && x.run.do.startsWith("setup.alta-") && a?.slug?.input) out.push(...(x.inputs ?? []).filter((i: Input) => i.id === a.slug.input));
      Object.values(x).forEach(walk);
    };
    walk(doc);
    return out;
  };
  it("the engine's list is read", () => { expect(reserved).toEqual(["alta", "altasystem"]); });
  for (const f of files) it(`${f.slice(3)}: every input of the owner's short name refuses the engine's list, in EN and FR`, () => {
    const found = slugInputs(JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8")));
    expect(found.length).toBeGreaterThan(0);
    for (const i of found) {
      expect(i.kind === "text" && [...(i.not?.values ?? [])].sort()).toEqual(reserved);
      expect(i.kind === "text" && i.not?.why.en && i.not.why.fr).toBeTruthy();
    }
  });
  it("engine/chart.json: the value slug of alta-os (core.settle's value-slug) refuses the engine's list", () => {
    const v = chartAt(new URL("../engine/chart.json", import.meta.url)).values.slug;
    const re = new RegExp(v.pattern);
    for (const r of reserved) expect(re.test(r), r).toBe(false);
    expect(re.test("ada")).toBe(true);
    expect(re.test("altaclub")).toBe(true);
  });
  it("checkGame refuses a malformed not", () => {
    const game = (input: object) => ({ schema: "alta.game/0.3", branches: [{ id: "b", title: L("B"), quests: [{ id: "q", uid: "b.q", act: 1, title: L("Q"), reward: { xp: 1 },
      steps: [{ id: "s", kind: "action", title: L("S"), human: null, inputs: [{ id: "n", label: L("n"), ...input }], run: { do: "agent.render-main", args: { name: { input: "n" } } } }] }] }] }) as unknown as Game;
    const probs = (input: object) => checkGame(game(input)).filter(p => / not/.test(p));
    expect(probs({ kind: "text", not: { values: ["alta"], why: L("no") } })).toEqual([]);
    expect(probs({ kind: "text", not: { values: [], why: L("no") } }).join()).toMatch(/not\.values is a list/);
    expect(probs({ kind: "text", not: { values: ["alta"] } }).join()).toMatch(/not\.why needs en/);
    expect(probs({ kind: "email", not: { values: ["a@b.cd"], why: L("no") } }).join()).toMatch(/not only on a text input/);
    expect(probs({ kind: "secret", not: { values: ["x"], why: L("no") } }).join()).toMatch(/a secret has no not/);
  });
  it("checkGame takes where a value is made (get), on any kind, secrets included; refuses a page that is not plain https", () => {
    const game = (input: object) => ({ schema: "alta.game/0.3", branches: [{ id: "b", title: L("B"), quests: [{ id: "q", uid: "b.q", act: 1, title: L("Q"), reward: { xp: 1 },
      steps: [{ id: "s", kind: "action", title: L("S"), human: null, inputs: [{ id: "n", label: L("n"), ...input }], run: { do: "agent.render-main", args: { name: { input: "n" } } } }] }] }] }) as unknown as Game;
    const probs = (input: object) => checkGame(game(input)).filter(p => / get/.test(p));
    const how = L("Send /newbot to BotFather, then copy the token.");
    expect(probs({ kind: "text", get: { url: "https://t.me/BotFather", how } })).toEqual([]);
    for (const url of ["http://t.me/BotFather", "https://user@t.me/x", "https://t.me:8443/x", "javascript:alert(1)", "https://localhost/x", `https://t.me/${"a".repeat(300)}`])
      expect(probs({ kind: "text", get: { url, how } }).join(), url).toMatch(/get\.url is an https:\/\/ address/);
    expect(probs({ kind: "text", get: { url: "https://t.me/BotFather" } }).join()).toMatch(/get\.how needs en/);
    expect(probs({ kind: "text", get: "https://t.me/BotFather" }).join()).toMatch(/get is \{ url, how \}/);
  });
});

describe("arguments: paramProblems and resolveArgs", () => {
  it("paramProblems checks closed lists and kinds, required arguments, and refuses what looks like a secret", () => {
    expect(runArgsProblems).toBe(paramProblems);
    expect(paramProblems("llm.signin", { mind: "claude" })).toEqual([]);
    expect(paramProblems("llm.signin", { mind: "gpt" })).toEqual(["mind must be one of claude, codex"]);
    expect(paramProblems("agent.render-main", {})).toEqual(["name is required"]);
    expect(paramProblems("agent.render-main", { name: "x".repeat(41) })[0]).toMatch(/longer than 40/);
    expect(paramProblems("connector.connect", { id: "google", email: "nope" })).toEqual(["email is not an e-mail address"]);
    expect(paramProblems("channel.connect", { channel: "telegram", token: "123:abc" })).toContain("token is a secret: it is never given in args");
    expect(paramProblems("channel.connect", { channel: "telegram" })).toEqual([]); // a secret argument is never required in args
    expect(paramProblems("agent.message", { text: "my api_key is sk-abc" })[0]).toMatch(/looks like a secret/);
    expect(looksSecret("sk-ant-0123")).toBe(true);
    expect(looksSecret("telegram")).toBe(false);
    // "sk-" only at the start of a word: a script named disk-cleanup is not a key.
    expect(looksSecret("disk-cleanup")).toBe(false);
    expect(looksSecret("agents/operator/bin/disk-cleanup.sh")).toBe(false);
    expect(looksSecret("pasted sk-proj-abc123 here")).toBe(true);
  });
  const step: Pick<Step, "run" | "inputs"> = {
    inputs: [
      { id: "token", kind: "secret", label: L("Token") },
      { id: "code", kind: "text", label: L("Code"), max: 16, saves: "answers.tg.code" },
    ],
    run: { do: "channel.connect", args: { channel: { answer: "answers.tg.channel" }, token: { input: "token" } } },
  };
  it("resolveArgs replaces references, keeps secrets out of args and only names where they go", () => {
    const value = "123456:SECRET-bot-token";
    const r = resolveArgs(step, "macos", { token: value, code: "AB12" }, { "tg.channel": "telegram" });
    expect(r.args).toEqual({ channel: "telegram" });
    expect(r.secretIds).toEqual(["token"]);
    expect(r.secretParams).toEqual({ token: "token" });
    expect(r.saves).toEqual({ "tg.code": "AB12" });
    expect(r.problems).toEqual([]);
    expect(JSON.stringify(r)).not.toContain(value);
  });
  it("resolveArgs says what is missing, in words", () => {
    const r = resolveArgs(step, "macos", {}, {});
    expect(r.problems).toContain("code is required");
    expect(r.problems).toContain("channel: no answer yet");
    expect(resolveArgs({ run: { linux: { do: "app.open", args: { app: "alta" } } } }, "macos", {}).problems).toEqual(["nothing to run on macos"]);
    const literal = resolveArgs({ run: { do: "app.open", args: { app: "alta" } } }, "macos", {});
    expect(literal).toMatchObject({ args: { app: "alta" }, problems: [] });
  });
});

describe("check types declared, files to come", () => {
  it("TABLE lists bin, permission, channel, account, backup, host and part", () => {
    for (const t of ["bin", "permission", "channel", "account", "backup", "host", "part"]) expect(Object.keys(TABLE), t).toContain(t);
  });
  it("an absent file answers unverifiable, not in this version", async () => {
    // account, backup and part have their files (tests/exec-alta.test.ts).
    for (const c of [{ type: "permission", name: "microphone" }, { type: "channel", id: "telegram" }, { type: "host", mode: "hosted" }].filter(c => !existsSync(new URL(`../server/checks/${c.type}.mjs`, import.meta.url))))
      expect(await runCheck(c, { home: "/nonexistent" })).toEqual({ status: "unverifiable", detail: `check type ${c.type} is not in this version` });
  });
});
