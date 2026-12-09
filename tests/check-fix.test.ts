// What a check says to do when it does not pass (core/steps/checks.ts checkFix), and how the server carries it: every
// result that does not pass has a sentence in both languages; `all` passes on the sentence of the entry that failed.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkFix } from "../core/steps/checks";
import { sandboxEnv } from "./helpers/server";

describe("checkFix: what to do, by the check's type", () => {
  it("nothing when it passes; check again later when it cannot be read", () => {
    expect(checkFix({ type: "bin", name: "gog" }, { status: "pass", detail: "" })).toBeUndefined();
    expect(checkFix({ type: "bin", name: "gog" }, { status: "unverifiable", detail: "" })?.en).toMatch(/Check again in a moment/);
  });
  it("names the program, the module, the skill; points at the step to redo; never says you", () => {
    const cases: [Record<string, unknown>, RegExp][] = [
      [{ type: "bin", name: "gog" }, /^gog is not installed.*install step/],
      [{ type: "module", id: "google" }, /The google module is not running/],
      [{ type: "skill", name: "mail-calendar" }, /mail-calendar skill/],
      [{ type: "account", service: "google" }, /No account is connected/],
      [{ type: "signin", tool: "rmapi" }, /sign-in step/],
      [{ type: "mystery" }, /Do the step above again/],
    ];
    for (const [c, re] of cases) {
      const f = checkFix(c as never, { status: "fail", detail: "x" })!;
      expect(f.en, JSON.stringify(c)).toMatch(re);
      expect(f.fr.length).toBeGreaterThan(10);
      expect(`${f.en} ${f.fr}`).not.toMatch(/\b(you|your|tu|ton|ta|tes)\b/i);
    }
    expect(checkFix({ type: "account", service: "google", scope: "gmail" }, { status: "fail", detail: "Google is connected, without gmail" })!.en).toMatch(/Gmail did not answer/);
    expect(checkFix({ type: "signin", tool: "rmapi" }, { status: "fail", detail: "x", reason: "not-installed" })!.en).toMatch(/rmapi is not installed/);
    // A value or a need of a chart is answered in its step; a chart alone is installed.
    expect(checkFix({ type: "chart", id: "alta-os", value: "timezone" }, { status: "fail", detail: "x" })!.en).toMatch(/answer is not given yet/);
    expect(checkFix({ type: "chart", id: "core-agents", need: "channel" }, { status: "fail", detail: "x" })!.en).toMatch(/choice is not made yet/);
    expect(checkFix({ type: "chart", id: "sunrise" }, { status: "fail", detail: "x" })!.en).toMatch(/sunrise is not installed yet/);
    expect(checkFix({ type: "backup", restoreTested: true }, { status: "fail", detail: "x" })!.en).toMatch(/restore test/);
  });
  it("never repeats a value read from the machine: only the check's own fields, cleaned", () => {
    expect(checkFix({ type: "bin", name: "a/../b<script>" }, { status: "fail", detail: "x" })!.en).not.toMatch(/[<>/]/);
  });
});

describe("the server: the game's checks carry the sentence, all says its entry's", () => {
  it("a missing program, alone and inside all", async () => {
    Object.assign(process.env, sandboxEnv(mkdtempSync(join(tmpdir(), "world-check-fix-"))));
    const { runCheck, withFix } = await import("../server/checks/index.mjs" as any);
    const env = { home: process.env.ALTA_USER_HOME, map: {} };
    const read = async (c: object) => withFix(c, await runCheck(c, env), env);
    expect((await runCheck({ type: "bin", name: "zz-not-here" }, env)).fix).toBeUndefined();
    const one = await read({ type: "bin", name: "zz-not-here" });
    expect(one).toMatchObject({ status: "fail", fix: { en: expect.stringMatching(/^zz-not-here is not installed/) } });
    const both = await read({ type: "all", of: [{ type: "module", id: "nope" }, { type: "bin", name: "zz-not-here" }] }, env);
    expect(both.status).toBe("fail");
    expect(both.fix.en).toMatch(/The nope module is not running/);
  });
});
