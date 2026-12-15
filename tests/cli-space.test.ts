// `alta space add|list|rename|remove` and `alta install|uninstall --space <id>` (RFC 0020 §3), through a sandboxed
// server with --allow-install: the commands show the server's refusals (SpaceExists, SpaceMissing, InstancesLeft,
// DefaultSpace, a space not on the machine, a bad id) and change nothing without --yes. A temporary home, the fakes.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, ROOT, sandboxEnv, type Running } from "./helpers/server";
import { EXIT, main } from "../tools/cli/src/world/cli";

let srv: Running;
const env = sandboxEnv(undefined, { ALTA_CHARTS: join(ROOT, "examples/chart-agent") });
const HOME = env.ALTA_USER_HOME;
const token = process.env.ALTA_TOKEN;
async function alta(...argv: string[]) {
  const out: string[] = [], err: string[] = [];
  const code = await main([...argv, "--server", srv.base], { out: x => out.push(x), err: x => err.push(x), cwd: HOME });
  return { code, out: out.join("\n"), err: err.join("\n") };
}
const spacesFile = () => JSON.parse(readFileSync(join(HOME, ".config/alta/spaces.json"), "utf8")).spaces.map((s: any) => [s.id, s.title]);

beforeAll(async () => {
  process.env.ALTA_TOKEN = "test-token";
  srv = await launchServer(["--allow-install"], { env, home: HOME });
}, 60000);
afterAll(() => { srv?.stop(); if (token === undefined) delete process.env.ALTA_TOKEN; else process.env.ALTA_TOKEN = token; });

describe("alta space", () => {
  it("adds a space and refuses one that exists or a bad id; renames it", async () => {
    const a = await alta("space", "add", "atelier-nord", "--title", "Atelier Nord");
    expect(a.err).toBe("");
    expect(a.out).toContain("space atelier-nord added: Atelier Nord");
    const again = await alta("space", "add", "atelier-nord", "--title", "Again");
    expect(again.code).toBe(1);
    expect(again.err).toMatch(/atelier-nord: the space atelier-nord exists/);
    expect((await alta("space", "add", "Bad_Id", "--title", "x")).code).toBe(EXIT.usage);
    expect((await alta("space", "add", "machine", "--title", "x")).code).toBe(1);
    expect((await alta("space", "add", "no-title")).code).toBe(EXIT.usage);
    const r = await alta("space", "rename", "atelier-nord", "Atelier du Nord");
    expect(r.out).toBe("space atelier-nord: Atelier du Nord");
    expect((await alta("space", "rename", "nowhere", "x")).code).toBe(1);
    expect(spacesFile()).toEqual([["default", "This machine"], ["atelier-nord", "Atelier du Nord"]]);
  });

  it("talk: adds a channel group to a space; refuses one it has, a bad provider, and options without talk", async () => {
    const t = await alta("space", "talk", "atelier-nord", "main", "--title", "Atelier Nord", "--provider", "inbox", "--for", "all");
    expect(t.err).toBe("");
    expect(t.out).toContain("space atelier-nord: group main (Atelier Nord) on inbox, for all");
    expect(JSON.parse(readFileSync(join(HOME, ".config/alta/spaces.json"), "utf8")).spaces[1].talk).toEqual([{ id: "main", title: "Atelier Nord", provider: "inbox", for: "all" }]);
    const again = await alta("space", "talk", "atelier-nord", "main", "--title", "Again", "--provider", "inbox", "--for", "all");
    expect(again.code).toBe(1);
    expect(again.err).toMatch(/atelier-nord: the space atelier-nord has a group main/);
    expect((await alta("space", "talk", "atelier-nord", "other", "--title", "X", "--provider", "ollama", "--for", "all")).code).toBe(1);
    expect((await alta("space", "talk", "atelier-nord", "other", "--title", "X", "--provider", "inbox")).code).toBe(EXIT.usage);
    expect((await alta("space", "add", "x-y", "--title", "X", "--provider", "inbox")).code).toBe(EXIT.usage);
  });

  it("channel: what a space uses a channel provider for, and its layout; refuses what the provider does not have; takes it out", async () => {
    const c = await alta("space", "channel", "default", "telegram", "--uses", "talk,read", "--layout", "per-person");
    expect(c.err).toBe("");
    expect(c.out).toBe("space default: telegram used to talk and read, per-person");
    const file = () => JSON.parse(readFileSync(join(HOME, ".config/alta/spaces.json"), "utf8")).spaces[0].channels;
    expect(file()).toEqual([{ provider: "telegram", uses: ["talk", "read"], layout: "per-person" }]);
    // The local inbox has one layout and is not read.
    expect((await alta("space", "channel", "default", "inbox", "--uses", "talk", "--layout", "per-agent")).code).toBe(1);
    expect((await alta("space", "channel", "default", "inbox", "--uses", "read")).code).toBe(1);
    expect((await alta("space", "channel", "default", "ollama", "--uses", "talk")).code).toBe(1);
    expect((await alta("space", "channel", "default", "telegram")).code).toBe(EXIT.usage);
    expect((await alta("space", "add", "x-y", "--title", "X", "--uses", "talk")).code).toBe(EXIT.usage);
    const out = await alta("space", "channel", "default", "telegram", "--uses", ",");
    expect(out.out).toBe("space default: telegram is no longer used");
    expect(file()).toBeUndefined();
  });

  it("lists the spaces from the machine's document", async () => {
    const l = await alta("space", "list");
    expect(l.code).toBe(EXIT.ok);
    expect(l.out).toMatch(/^default\s+This machine: \d+ charts?/m);
    expect(l.out).toMatch(/^atelier-nord\s+Atelier du Nord: 0 charts/m);
    expect(JSON.parse((await alta("space", "list", "--json")).out).spaces.map((s: any) => s.id)).toEqual(["default", "atelier-nord"]);
  });

  it("install --space: refused without a space once there are two, and in a space not on the machine; the plan names it", async () => {
    const none = await alta("install", "space-lead", "--yes");
    expect(none.code).toBe(1);
    expect(none.err).toMatch(/name it \(space\)/);
    expect((await alta("install", "space-lead", "--space", "nowhere")).err).toMatch(/no space nowhere on this machine/);
    expect((await alta("install", "space-lead", "--space", "Not--One")).code).toBe(EXIT.usage);
    const plan = await alta("install", "space-lead", "--space", "atelier-nord");
    expect(plan.code, plan.err).toBe(EXIT.ok);
    expect(plan.out).toMatch(/Nothing changed/);
    // the consent records it in its space (the steps need the owner: the app runs them)
    const c = await fetch(`${srv.base}/api/charts/consent`, { method: "POST", headers: { "X-Alta-Token": "test-token", Origin: srv.base, "Content-Type": "application/json" }, body: JSON.stringify({ id: "space-lead", space: "atelier-nord" }) });
    expect(((await c.json()) as any).quest).toBe("core.atelier-nord.space-lead.install");
    const twice = await alta("install", "space-lead", "--space", "atelier-nord");
    // Recorded at its consent, none of its steps run: recorded, not installed; the upgrade runs its steps.
    expect(twice.err).toMatch(/space-lead 0\.1\.0 is recorded in atelier-nord \(revision 1\) but does not work yet \(health: missing\)\n.*`alta upgrade space-lead --space atelier-nord --yes` runs its steps again/);
  });

  it("remove: the plan says its charts go first; --yes is refused while one is left, and for default", async () => {
    const p = await alta("space", "remove", "atelier-nord");
    expect(p.code).toBe(EXIT.ok);
    expect(p.out).toContain("alta uninstall space-lead --space atelier-nord --yes   (the lead)");
    expect(p.out).toContain("Nothing changed. Remove its charts first");
    const y = await alta("space", "remove", "atelier-nord", "--yes");
    expect(y.code).toBe(1);
    expect(y.err).toMatch(/remove the charts of atelier-nord first: space-lead/);
    expect((await alta("space", "remove", "default")).err).toMatch(/default is never removed/);
  });

  it("uninstall --space removes the release of that space only, then the space goes", async () => {
    expect((await alta("uninstall", "space-lead")).err).toMatch(/space-lead is not installed here/);
    const plan = await alta("uninstall", "space-lead", "--space", "atelier-nord");
    expect(plan.out).toMatch(/^uninstall space-lead from atelier-nord:/);
    expect(plan.out).toContain("Nothing changed");
    expect((await alta("uninstall", "space-lead", "--space", "default", "--yes")).err).toMatch(/space-lead is not installed in default/);
    // Its undo steps act on the runtime (agent.archive in the space): the app or the command runs them once the runtime's
    // adapter takes the argument `space`; here the release is marked and archived through the same routes the command uses.
    const H = { "X-Alta-Token": "test-token", Origin: srv.base, "Content-Type": "application/json" };
    const m = await fetch(`${srv.base}/api/charts/remove`, { method: "POST", headers: H, body: JSON.stringify({ id: "space-lead", space: "atelier-nord" }) });
    expect(((await m.json()) as any).quest).toBe("core.atelier-nord.space-lead.remove");
    expect((await fetch(`${srv.base}/api/charts/forget`, { method: "POST", headers: H, body: JSON.stringify({ id: "space-lead", space: "atelier-nord" }) })).status).toBe(200);
    const y = await alta("space", "remove", "atelier-nord", "--yes");
    expect(y.err).toBe("");
    expect(y.out).toMatch(/space atelier-nord removed/);
    expect(spacesFile()).toEqual([["default", "This machine"]]);
  });
});
