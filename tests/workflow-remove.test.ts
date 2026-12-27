// A module's removal (workflow.remove, the inverse of workflow.install): the commands its installer linked in
// ~/.local/bin and the skills it copied go to the archive, nothing else is touched; and a chart installed by a
// workflow.install part gets that step in its remove plan. Everything in a temporary home.
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { installPlan } from "../core/charts/plan";
import { ROOT } from "./helpers/server";
import { chartAt } from "./helpers/charts";

const HOME = mkdtempSync(join(tmpdir(), "alta-workflow-remove-"));
process.env.ALTA_USER_HOME = HOME;
// The fakes only: the services' stop goes to tests/fakes/bin/launchctl, never to this machine's launchd.
process.env.ALTA_SANDBOX = "1";
process.env.ALTA_BIN_PATH = join(ROOT, "tests/fakes/bin");
process.env.ALTA_WORKSHOP_SKILLS = join(HOME, "skills");
process.env.ALTA_OS_REPO = join(HOME, "core");
const MANIFEST = `layer: owner
modules:
  people-digest:
    kind: workflow
    source: "alta-system/workflows/people-digest"
    check:
      - "x"
  briefing:
    kind: workflow
    source: "alta-system/workflows/briefing"
    description: "Briefs"
    files: []
    check:
      - "~/alta/modules/briefing/scripts/check.sh"
  mine:
    kind: owner
`;
const bin = join(HOME, ".local/bin");
const briefing = chartAt(join(ROOT, "modules/briefing/chart.json"));

describe("workflow.remove", () => {
  it("is the step that undoes a workflow.install part", () => {
    const steps = installPlan(briefing).remove.steps as any[];
    expect(steps.map(s => s.run)).toContainEqual({ do: "workflow.remove", args: { id: "briefing" } });
    expect(steps.find(s => s.run?.do === "workflow.remove").title).toEqual({ en: "Uninstall Briefs", fr: "Désinstaller Briefs" });
  });

  it("archives the module's links and skills, and leaves the rest", async () => {
    mkdirSync(bin, { recursive: true });
    const gone = join(HOME, "old-app/Contents/Resources/app/modules/briefing");   // a copy that is not there any more
    symlinkSync(join(gone, "sunrise.py"), join(bin, "sunrise.py"));
    symlinkSync(join(ROOT, "modules/briefing/ai-news.py"), join(bin, "ai-news.py"));
    symlinkSync(join(HOME, "core/overlays/briefing/hooks/title"), join(bin, "title"));
    symlinkSync(join(HOME, "core/overlays/briefing/hooks/my-brief"), join(bin, "my-brief"));   // the owner's own, no hook names it
    mkdirSync(join(HOME, "core/overlays/briefing"), { recursive: true });
    writeFileSync(join(HOME, "core/overlays/briefing/hooks.json"), JSON.stringify({ schema: 1, tool: "briefing", hooks: { title: { command: ["title"] } } }));
    symlinkSync(join(ROOT, "modules/remarkable-tools/rm-deliver"), join(bin, "rm-deliver"));   // another module's
    writeFileSync(join(bin, "briefing-collect.sh"), "#!/bin/sh\n");   // a file, not a link: not the module's to take
    mkdirSync(join(HOME, "core"), { recursive: true });
    writeFileSync(join(HOME, "core/MANIFEST.yaml"), MANIFEST);
    for (const s of ["morning-briefing", "bedtime-briefing", "other-skill"]) { mkdirSync(join(HOME, "skills", s), { recursive: true }); writeFileSync(join(HOME, "skills", s, "SKILL.md"), s); }

    const ex = (await import("../server/exec/workflow-remove.mjs" as any)).default;
    expect(ex.validate({ id: "briefing" })).toEqual([]);
    expect(ex.validate({ id: "nope" }).length).toBeGreaterThan(0);
    const probe = await ex.probe({ id: "briefing" });
    expect(probe).toEqual({ links: ["ai-news.py", "sunrise.py", "title"], skills: ["bedtime-briefing", "morning-briefing"], manifest: true, services: [] });
    const card = ex.plan({ id: "briefing" }, probe);
    expect(card.title).toEqual({ en: "Uninstall: Briefs", fr: "Désinstaller : Briefs" });
    expect(card.body.en).toContain("3 command(s) of ~/.local/bin (ai-news.py, sunrise.py, title)");
    expect(card.body.fr).toContain("rien n'est effacé");
    expect(card.body.en).toContain("Its line in MANIFEST.yaml is taken out.");

    expect(await ex.run({ id: "briefing" })).toMatchObject({ ok: true });
    expect(readdirSync(bin).sort()).toEqual(["briefing-collect.sh", "my-brief", "rm-deliver"]);
    expect(readdirSync(join(HOME, "skills"))).toEqual(["other-skill"]);
    // Only its own entry leaves the owner's MANIFEST.yaml.
    expect(readFileSync(join(HOME, "core/MANIFEST.yaml"), "utf8")).toBe(MANIFEST.replace(/  briefing:\n(    .*\n)*/, ""));
    const day = readdirSync(join(HOME, ".local/share/archive"))[0];
    const arch = join(HOME, ".local/share/archive", day, "briefing");
    expect(readdirSync(arch).filter(f => f !== "skills").map(f => f.replace(/\.\d{6}$/, "")).sort()).toEqual(["ai-news.py", "sunrise.py", "title"]);
    expect(lstatSync(join(arch, readdirSync(arch).find(f => f.startsWith("sunrise"))!)).isSymbolicLink()).toBe(true);
    expect(readdirSync(join(arch, "skills")).length).toBe(2);

    // Only its MANIFEST.yaml line left: the card says that alone.
    writeFileSync(join(HOME, "core/MANIFEST.yaml"), MANIFEST);
    expect(ex.plan({ id: "briefing" }, await ex.probe({ id: "briefing" })).body).toEqual({
      en: "Its line in MANIFEST.yaml is taken out. What it requires stays: another chart may use it.",
      fr: "Sa ligne de MANIFEST.yaml est retirée. Ce dont il a besoin reste : un autre chart peut s'en servir.",
    });
    await ex.run({ id: "briefing" });
    // Run again: nothing left, it says so.
    expect(ex.plan({ id: "briefing" }, await ex.probe({ id: "briefing" })).body.en).toBe("Nothing of Briefs is left on this machine.");
    expect(await ex.run({ id: "briefing" })).toMatchObject({ ok: true, archived: { links: [], skills: [], services: [] }, manifest: false });
    expect(existsSync(join(bin, "rm-deliver"))).toBe(true);
  });

  it("stops the services the module's chart owns, and archives their files", async () => {
    if (process.platform !== "darwin") return;
    const agents = join(HOME, "Library/LaunchAgents"), plist = join(agents, "ai.altasystem.local-voice.plist");
    mkdirSync(agents, { recursive: true });
    writeFileSync(plist, "<plist/>");
    writeFileSync(join(agents, "ai.altasystem.other.plist"), "<plist/>");
    writeFileSync(join(HOME, ".fake-launchd.json"), JSON.stringify({ loaded: ["ai.altasystem.local-voice", "ai.altasystem.other"] }));
    const ex = (await import("../server/exec/workflow-remove.mjs" as any)).default;
    const probe = await ex.probe({ id: "local-voice" });
    expect(probe.services).toEqual(["ai.altasystem.local-voice"]);
    const card = ex.plan({ id: "local-voice" }, probe);
    expect(card.body.en).toContain("Its service ai.altasystem.local-voice stops, and its file goes to the archive.");
    expect(card.body.fr).toContain("Son service ai.altasystem.local-voice s'arrête");
    expect(await ex.run({ id: "local-voice" })).toMatchObject({ ok: true, archived: { services: ["ai.altasystem.local-voice"] } });
    expect(JSON.parse(readFileSync(join(HOME, ".fake-launchd.json"), "utf8")).loaded).toEqual(["ai.altasystem.other"]);
    expect(existsSync(plist)).toBe(false);
    expect(existsSync(join(agents, "ai.altasystem.other.plist"))).toBe(true);
    const day = readdirSync(join(HOME, ".local/share/archive"))[0];
    expect(readdirSync(join(HOME, ".local/share/archive", day, "local-voice")).some(f => f.startsWith("ai.altasystem.local-voice.plist."))).toBe(true);
    // Nothing left: run again, nothing stopped.
    expect((await ex.probe({ id: "local-voice" })).services).toEqual([]);
  });

  it("takes out its entry whole when it is the last one and the file has no final newline", async () => {
    const ex = (await import("../server/exec/workflow-remove.mjs" as any)).default;
    const file = join(HOME, "core/MANIFEST.yaml"), before = "layer: owner\nmodules:\n  mine:\n    kind: owner\n";
    mkdirSync(join(HOME, "core"), { recursive: true });
    for (const end of ["", "\n", "\n\n"]) {
      writeFileSync(file, `${before}  briefing:\n    kind: workflow\n    source: "alta-system/workflows/briefing"\n    check:\n      - "~/x/check.sh"${end}`);
      expect(await ex.run({ id: "briefing" })).toMatchObject({ ok: true, manifest: true });
      expect(readFileSync(file, "utf8")).toBe(before);
    }
  });

  it("a service that does not stop fails the removal, its file left in place; one not loaded is archived", async () => {
    vi.resetModules();
    vi.doMock("node:os", async original => { const os: any = await original(); return { ...os, platform: () => "darwin", default: { ...os, platform: () => "darwin" } }; });
    const label = "ai.altasystem.local-voice", agents = join(HOME, "Library/LaunchAgents"), plist = join(agents, `${label}.plist`);
    try {
      const ex = (await import("../server/exec/workflow-remove.mjs" as any)).default;
      mkdirSync(agents, { recursive: true });
      mkdirSync(bin, { recursive: true });
      writeFileSync(plist, "<plist/>");
      symlinkSync(join(ROOT, "modules/local-voice/x"), join(bin, "local-voice-x"));
      writeFileSync(join(HOME, ".fake-launchd.json"), JSON.stringify({ loaded: [label] }));
      process.env.FAKE_LAUNCHCTL_FAIL = "bootout";
      expect(await ex.run({ id: "local-voice" })).toEqual({ ok: false, error: expect.stringContaining(`the service ${label} did not stop`) });
      expect(existsSync(plist)).toBe(true);
      expect(await ex.probe({ id: "local-voice" })).toMatchObject({ services: [label], links: ["local-voice-x"] });
      delete process.env.FAKE_LAUNCHCTL_FAIL;
      writeFileSync(join(HOME, ".fake-launchd.json"), JSON.stringify({ loaded: [] }));
      expect(await ex.run({ id: "local-voice" })).toMatchObject({ ok: true, archived: { services: [label], links: ["local-voice-x"] } });
      expect(existsSync(plist)).toBe(false);
    } finally { delete process.env.FAKE_LAUNCHCTL_FAIL; vi.doUnmock("node:os"); vi.resetModules(); }
  }, 30_000);

  it("its card, through the runs engine, says how to undo it: add the chart again", async () => {
    const { createEngine } = await import("../server/runs/engine.mjs" as any);
    const e = createEngine({ caps: { install: true }, host: { os: "macos", arch: "arm64", hosted: false } });
    const p = await e.plan("workflow.remove", { id: "briefing" });
    expect(p.card.undo).toMatchObject({ how: "command", text: { en: "Adding the chart again installs the module again.", fr: "Ajouter de nouveau le chart réinstalle le module." } });
  });
});
