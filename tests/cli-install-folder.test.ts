// `alta install <folder>` (tools/cli/src/local.ts), in a temporary home with the fakes: a chart written by `alta chart
// new` is linted, copied to ~/.local/share/alta/charts/local/<id>/ and installed through the machine's server; an
// upgrade from the folder copies the new version again; the copy is read in place of any chart
// of that id until `alta chart drop`, except a module where the server runs a checkout; `local` is a reserved repository name; `alta install <id>`
// with a folder of that name here says how to install it.
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { releaseFile } from "./helpers/releases";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { isFolderArg } from "../tools/cli/src/local";
import { launchServer, sandboxEnv, type Running } from "./helpers/server";
import { main } from "../tools/cli/src/main";

const ROOT = join(import.meta.dirname, "..");

describe("isFolderArg", () => {
  it("takes a path as a folder and an id as an id", () => {
    const d = mkdtempSync(join(tmpdir(), "alta-arg-"));
    mkdirSync(join(d, "My_Chart"));
    writeFileSync(join(d, "My_Chart", "chart.json"), "{}");
    mkdirSync(join(d, "morning-brief"));
    writeFileSync(join(d, "morning-brief", "chart.json"), "{}");
    expect(isFolderArg("./morning-brief", d)).toBe(true);
    expect(isFolderArg("charts/morning-brief", d)).toBe(true);
    expect(isFolderArg("~/charts/morning-brief", d)).toBe(true);
    expect(isFolderArg("..", d)).toBe(true);
    expect(isFolderArg("My_Chart", d)).toBe(true);
    expect(isFolderArg("morning-brief", d)).toBe(false);
    expect(isFolderArg("teaser-editor", d)).toBe(false);
  });
});

describe("alta install <folder>, through the server", () => {
  const work = mkdtempSync(join(tmpdir(), "alta-install-folder-"));
  const charts = join(work, "charts");
  const env = sandboxEnv(undefined, { ALTA_CHARTS: charts });
  // Signed in to Claude: the sign-in step of the mind a release picked holds at once (its check).
  writeFileSync(join(env.ALTA_USER_HOME, ".fake-claude-login"), "");
  const home = env.ALTA_USER_HOME;
  const local = join(home, ".local/share/alta/charts/local");
  let base = "", H: Record<string, string> = {};
  const alta = async (...argv: string[]) => {
    let out = "", err = "";
    const code = await main(argv, { out: s => { out += s + "\n"; }, err: s => { err += s + "\n"; }, cwd: work });
    return { code, out, err };
  };
  const release = (id: string) => JSON.parse(readFileSync(releaseFile(home, id), "utf8"));
  const setChart = (dir: string, patch: Record<string, unknown>) => {
    const f = join(dir, "chart.json");
    writeFileSync(f, JSON.stringify({ ...JSON.parse(readFileSync(f, "utf8")), ...patch }, null, 2) + "\n");
  };
  let srv: Running | undefined;
  const was: Record<string, string | undefined> = {};

  beforeAll(async () => {
    mkdirSync(charts, { recursive: true });
    cpSync(join(ROOT, "examples/chart-agent/teaser-editor"), join(charts, "teaser-editor"), { recursive: true });
    const os = join(home, ".local/state/alta/charts/alta-os");
    mkdirSync(os, { recursive: true });
    writeFileSync(join(os, "release.json"), JSON.stringify({ chart: "alta-os", version: "0.1.0", revision: 1, installedAt: new Date().toISOString(), conditions: {}, folder: join(ROOT, "engine") }));
    for (const k of ["ALTA_TOKEN", "ALTA_USER_HOME", "ALTA_CHARTS", "ALTA_HOME"]) was[k] = process.env[k];
    process.env.ALTA_TOKEN = "test-token"; process.env.ALTA_USER_HOME = home; process.env.ALTA_CHARTS = charts; delete process.env.ALTA_HOME;
    srv = await launchServer(["--allow-install", "--allow-setup"], { env });
    base = srv.base;
    H = { "X-Alta-Token": "test-token", Origin: base, "Content-Type": "application/json" };
    expect((await alta("chart", "new", "morning-brief", "--kind", "agent")).code).toBe(0);
  });
  afterAll(() => {
    srv?.stop();
    for (const [k, v] of Object.entries(was)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  });

  it("an id the server does not know, with a folder of that name here: the hint", async () => {
    const r = await alta("install", "morning-brief", "--server", base);
    expect(r.code).toBe(1);
    expect(r.err).toMatch(/no chart morning-brief here/);
    expect(r.err).toMatch(/a folder morning-brief\/ with a chart\.json is here: alta install \.\/morning-brief/);
    expect(existsSync(local)).toBe(false);
  });

  it("an app older than the chart's format: said with its version and what to do, and the copy taken back", async () => {
    const old = createServer((q, r) => { const at = q.url === "/api/update"; r.writeHead(at ? 200 : 404, { "Content-Type": "application/json" }); r.end(JSON.stringify(at ? { current: "0.2.24" } : { error: "no chart morning-brief here" })); });
    await new Promise<void>(ok => old.listen(0, "127.0.0.1", ok));
    try {
      const r = await alta("install", "./morning-brief", "--server", `http://127.0.0.1:${(old.address() as AddressInfo).port}`);
      expect(r.code).toBe(1);
      expect(r.err).toMatch(/the app of this machine \(0\.2\.24\) does not read this chart, written in alta\.chart\/0\.\d+/);
      expect(r.err).toContain("Update the app (Settings › This Mac), then run `alta install ./morning-brief` again");
      expect(existsSync(join(local, "morning-brief"))).toBe(false);
    } finally { old.close(); }
  });
  it("lints, copies, plans; with --yes installs; the template says it comes from local", async () => {
    const plan = await alta("install", "./morning-brief", "--server", base);
    expect(plan.code, plan.out + plan.err).toBe(0);
    expect(plan.out).toMatch(new RegExp(`copied morning-brief 0\\.1\\.0 from \\./morning-brief to ${join(local, "morning-brief").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
    expect(plan.out).toMatch(/morning-brief 0\.1\.0 \(agent\)/);
    expect(plan.out).toMatch(/Nothing installed \(only the copy above was made\)/);
    expect(existsSync(join(local, "morning-brief", "chart.json"))).toBe(true);
    expect(readdirSync(join(home, ".local/share/alta/charts")).filter(n => n.startsWith("."))).toEqual([]);
    const t = await (await fetch(base + "/api/charts/template", { method: "POST", headers: H, body: JSON.stringify({ id: "morning-brief" }) })).json();
    expect(t.from).toBe("local");

    const again = await alta("install", "./morning-brief", "--server", base, "--yes");
    expect(again.code, again.out + again.err).toBe(0);
    expect(again.out).toMatch(/the copy in .* is already this folder/);
    expect(again.out).toMatch(/release morning-brief 0\.1\.0, revision 1: recorded/);
    expect(release("morning-brief")).toMatchObject({ version: "0.1.0", revision: 1 });

    const st = await alta("status", "--history", "./morning-brief");
    expect(st.code, st.err).toBe(0);
    expect(st.out).toMatch(/0\.1\.0/);
  }, 120000);

  it("upgrade from the folder: the new version is copied again, the copy before goes to the archive", async () => {
    setChart(join(work, "morning-brief"), { version: "0.2.0" });
    // Only looked at: no copy stays, or the automatic updates of the server would take it without a yes.
    const look = await alta("upgrade", "./morning-brief", "--server", base);
    expect(look.code, look.out + look.err).toBe(0);
    expect(look.out).toMatch(/upgrade morning-brief: revision 1 \(0\.1\.0\) → revision 2 \(0\.2\.0\)/);
    expect(look.out).toMatch(/Nothing changed\. Run it again with --yes to upgrade/);
    expect(look.err).toMatch(/just made was taken back: the one before it is read again/);
    expect(JSON.parse(readFileSync(join(local, "morning-brief", "chart.json"), "utf8")).version).toBe("0.1.0");
    const up = await alta("upgrade", "./morning-brief", "--server", base, "--yes");
    expect(up.code, up.out + up.err).toBe(0);
    expect(up.out).toMatch(/copied morning-brief 0\.2\.0 .*\(the copy before went to .*local-morning-brief\./);
    expect(up.out).toMatch(/upgrade morning-brief: revision 1 \(0\.1\.0\) → revision 2 \(0\.2\.0\)/);
    expect(release("morning-brief")).toMatchObject({ version: "0.2.0", revision: 2, reason: "upgrade" });
    expect(JSON.parse(readFileSync(join(local, "morning-brief", "chart.json"), "utf8")).version).toBe("0.2.0");
  }, 120000);

  it("uninstall from the folder reads its id", async () => {
    const r = await alta("uninstall", "./morning-brief", "--server", base);
    expect(r.code, r.err).toBe(0);
    expect(r.out).toMatch(/^uninstall morning-brief:/);
    expect(r.out).toMatch(/Nothing changed/);
  });

  it("replaces the chart of ALTA_CHARTS or of a repository; refuses a module of a checkout before copying", async () => {
    // (the folder is named after the id, as alta lint wants)
    const mine = async (id: string) => { expect((await alta("chart", "new", `mine/${id}`, "--kind", "agent")).code).toBe(0); return `./mine/${id}`; };
    const from = async (id: string) => (await (await fetch(base + "/api/charts/template", { method: "POST", headers: H, body: JSON.stringify({ id, partial: true }) })).json()).from;
    const pulled = join(home, ".local/share/alta/charts/acme/evening-brief");
    expect((await alta("chart", "new", "theirs/evening-brief", "--kind", "agent")).code).toBe(0);
    cpSync(join(work, "theirs/evening-brief"), pulled, { recursive: true });
    for (const [id, was, words] of [["teaser-editor", "ALTA_CHARTS", /in place of the one of a folder of ALTA_CHARTS/], ["evening-brief", "acme", /in place of the one pulled from acme/]] as const) {
      expect(await from(id)).toBe(was);
      const a = await alta("install", await mine(id), "--server", base);
      expect(a.code, a.out + a.err).toBe(0);
      expect(a.out).toMatch(words);
      expect(await from(id)).toBe("local");
      const d = await alta("chart", "drop", id);
      expect(d.code, d.err).toBe(0);
      expect(await from(id)).toBe(was);
    }
    // This server runs from a checkout: the engine runs its modules from there.
    const b = await alta("install", await mine("briefing"), "--server", base);
    expect(b.code, b.out + b.err).toBe(1);
    expect(b.err).toMatch(/runs its modules from its own checkout of Alta OS: change modules\/briefing\/ there\. Nothing was copied/);
    expect(existsSync(join(local, "briefing"))).toBe(false);
  });

  it("a refusal leaves no copy: the chart is read as before, an earlier copy comes back", async () => {
    const from = async (id: string) => (await (await fetch(base + "/api/charts/template", { method: "POST", headers: H, body: JSON.stringify({ id, partial: true }) })).json()).from;
    // Not installed here: an upgrade is refused, the chart of ALTA_CHARTS is still the one read.
    const no = await alta("upgrade", "./mine/teaser-editor", "--server", base, "--yes");
    expect(no.code, no.out + no.err).toBe(1);
    expect(no.out).toMatch(/copied teaser-editor/);
    expect(no.err).toMatch(/teaser-editor is not installed.*alta install \.\/mine\/teaser-editor/);
    expect(no.err).toMatch(/the copy of teaser-editor just made was taken back: nothing was kept/);
    expect([existsSync(join(local, "teaser-editor")), await from("teaser-editor")]).toEqual([false, "ALTA_CHARTS"]);
    // Refused by the server at the record: a value it does not take.
    writeFileSync(join(work, "bad.json"), JSON.stringify({ nothing: "x" }));
    const bad = await alta("install", "./mine/teaser-editor", "--server", base, "--yes", "--values", "bad.json");
    expect(bad.code, bad.out + bad.err).toBe(1);
    expect([existsSync(join(local, "teaser-editor")), await from("teaser-editor")]).toEqual([false, "ALTA_CHARTS"]);
    // Installed at 0.2.0 from the folder: an install of 0.3.0 is refused, the copy of 0.2.0 comes back.
    setChart(join(work, "morning-brief"), { version: "0.3.0" });
    const again = await alta("install", "./morning-brief", "--server", base, "--yes");
    expect(again.code, again.out + again.err).toBe(1);
    expect(again.err).toMatch(/taken back: the one before it is read again/);
    expect(JSON.parse(readFileSync(join(local, "morning-brief", "chart.json"), "utf8")).version).toBe("0.2.0");
    setChart(join(work, "morning-brief"), { version: "0.2.0" });
    // A plugin alone: the chart the server made of it is taken back too.
    cpSync(join(ROOT, "modules/doctor/plugins/traditional-medicine"), join(work, "traditional-medicine"), { recursive: true });
    const plugin = await alta("upgrade", "./traditional-medicine", "--server", base, "--yes");
    expect(plugin.code, plugin.out + plugin.err).toBe(1);
    expect(plugin.err).toMatch(/just made was taken back: nothing was kept/);
    expect(existsSync(join(local, plugin.out.match(/made into the chart ([a-z0-9-]+)/)![1]))).toBe(false);
  });

  it("stops on a lint error, copies nothing", async () => {
    mkdirSync(join(work, "broken"));
    writeFileSync(join(work, "broken", "chart.json"), JSON.stringify({ schema: "alta.chart/0.2", name: "broken-chart", version: "x" }));
    const r = await alta("install", "./broken", "--server", base);
    expect(r.code).toBe(1);
    expect(r.err).toMatch(/FAIL/);
    expect(r.err).toMatch(/not installed: fix the problems first/);
    expect(existsSync(join(local, "broken-chart"))).toBe(false);
    expect((await alta("install", "./nowhere", "--server", base)).err).toMatch(/nowhere: no such folder/);
  });

  it("local is a reserved repository name; search and the market read the local copies without nonsense", async () => {
    const add = await alta("repo", "add", "local", "https://example.org/index.json");
    expect(add.code).not.toBe(0);
    expect(add.err).toMatch(/local is the name of the local folder of the charts installed from a folder/);
    const s = await alta("search", "--json");
    expect(s.code, s.err).toBe(0);
    expect(JSON.parse(s.out).charts.filter((c: { repo: string }) => c.repo === "local").map((c: { chart: string }) => c.chart)).toEqual(["morning-brief"]);
    const m = await fetch(base + "/api/market", { headers: H });
    expect(m.status).toBe(200);
    expect((await m.json()).repos.map((r: { name: string }) => r.name)).not.toContain("local");
    const list = await alta("repo", "list");
    expect(list.out).toMatch(/^local +1 charts .*copies made by alta install <folder>/m);
  });
});
