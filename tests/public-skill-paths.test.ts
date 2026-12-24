// The files of a public skill (runtimes/openclaw/lib/hub.mjs, verb `skill.read`) become files of a chart of the owner's own
// (core/agents/draft.ts): none may be named outside its own folder, whatever its registry says of it.
import { describe, expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";
import { chartFiles } from "../core/agents/draft";

const OUTSIDE = ["../../../../notes.md", "a/../../b.md", "/etc/notes.md", "a//b.md", "a\\..\\b.md", "./SKILL.md"];
const skill = (path: string) => ({ files: [{ path: "SKILL.md" }, { path }], decision: "pass", status: "clean" });
Object.assign(process.env, sandboxEnv(undefined, { ALTA_CLAWHUB: "http://127.0.0.1:1", FAKE_OPENCLAW_HUB: JSON.stringify({ ...Object.fromEntries(OUTSIDE.map((p, i) => [`out-${i}`, skill(p)])), fine: skill("notes/day one.md") }) }));
const { read } = await import("../runtimes/openclaw/lib/hub.mjs" as any);

describe("a public skill stays in its folder", () => {
  it("one that names a file elsewhere is refused before anything of it is fetched", async () => {
    for (const i of OUTSIDE.keys()) expect(await read({ ref: `@ann/out-${i}` }), OUTSIDE[i]).toMatchObject({ code: "Refused" });
    expect(await read({ ref: "@ann/fine" })).toMatchObject({ code: "Unreachable" }); // asked for: this registry is not there
  }, 30000);
  it("the chart of an agent takes no such file either", () => {
    const d = { name: "Guide", role: "Aider", how: "Calme.", skills: ["@ann/x"] };
    expect(() => chartFiles(d, { id: "guide", material: { skills: { "@ann/x": { files: [{ path: "SKILL.md", content: "" }, { path: "../../../x.md", content: "" }] } } } })).toThrow(/outside the chart/);
  });
});
