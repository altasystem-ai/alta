// A module's removal (workflow.remove, the inverse of workflow.install): the commands its installer linked in
// ~/.local/bin and the skills it copied go to the archive, nothing else is touched; and a chart installed by a
// workflow.install part gets that step in its remove plan. Everything in a temporary home.
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { installPlan } from "../core/charts/plan";
import { ROOT } from "./helpers/server";

const HOME = mkdtempSync(join(tmpdir(), "alta-workflow-remove-"));
process.env.ALTA_USER_HOME = HOME;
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
const briefing = JSON.parse(readFileSync(join(ROOT, "modules/briefing/chart.json"), "utf8"));

describe("workflow.remove", () => {
  it("is the step that undoes a workflow.install part", () => {
    const steps = installPlan(briefing).remove.steps as any[];
    expect(steps.map(s => s.run)).toContainEqual({ do: "workflow.remove", args: { id: "briefing" } });
    expect(steps.find(s => s.run?.do === "workflow.remove").title).toEqual({ en: "Uninstall Briefs", fr: "Désinstaller Points du jour" });
  });

  it("archives the module's links and skills, and leaves the rest", async () => {
    mkdirSync(bin, { recursive: true });
    const gone = join(HOME, "old-app/Contents/Resources/app/modules/briefing");   // a copy that is not there any more
    symlinkSync(join(gone, "sunrise.py"), join(bin, "sunrise.py"));
    symlinkSync(join(ROOT, "modules/briefing/ai-news.py"), join(bin, "ai-news.py"));
    symlinkSync(join(HOME, "core/overlays/briefing/hooks/title"), join(bin, "title"));
    symlinkSync(join(ROOT, "modules/remarkable-tools/rm-deliver"), join(bin, "rm-deliver"));   // another module's
    writeFileSync(join(bin, "briefing-collect.sh"), "#!/bin/sh\n");   // a file, not a link: not the module's to take
    mkdirSync(join(HOME, "core"), { recursive: true });
    writeFileSync(join(HOME, "core/MANIFEST.yaml"), MANIFEST);
    for (const s of ["morning-briefing", "bedtime-briefing", "other-skill"]) { mkdirSync(join(HOME, "skills", s), { recursive: true }); writeFileSync(join(HOME, "skills", s, "SKILL.md"), s); }

    const ex = (await import("../server/exec/workflow-remove.mjs" as any)).default;
    expect(ex.validate({ id: "briefing" })).toEqual([]);
    expect(ex.validate({ id: "nope" }).length).toBeGreaterThan(0);
    const probe = await ex.probe({ id: "briefing" });
    expect(probe).toEqual({ links: ["ai-news.py", "sunrise.py", "title"], skills: ["morning-briefing", "bedtime-briefing"], manifest: true });
    const card = ex.plan({ id: "briefing" }, probe);
    expect(card.title).toEqual({ en: "Uninstall: Briefs", fr: "Désinstaller : Points du jour" });
    expect(card.body.en).toContain("3 command(s) of ~/.local/bin (ai-news.py, sunrise.py, title)");
    expect(card.body.fr).toContain("rien n'est effacé");
    expect(card.body.en).toContain("Its line in MANIFEST.yaml is taken out.");

    expect(await ex.run({ id: "briefing" })).toMatchObject({ ok: true });
    expect(readdirSync(bin).sort()).toEqual(["briefing-collect.sh", "rm-deliver"]);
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
    expect(await ex.run({ id: "briefing" })).toMatchObject({ ok: true, archived: { links: [], skills: [] }, manifest: false });
    expect(existsSync(join(bin, "rm-deliver"))).toBe(true);
  });

  it("its card, through the runs engine, says how to undo it: add the chart again", async () => {
    const { createEngine } = await import("../server/runs/engine.mjs" as any);
    const e = createEngine({ caps: { install: true }, host: { os: "macos", arch: "arm64", hosted: false } });
    const p = await e.plan("workflow.remove", { id: "briefing" });
    expect(p.card.undo).toMatchObject({ how: "command", text: { en: "Adding the chart again installs the module again.", fr: "Ajouter de nouveau le chart réinstalle le module." } });
  });
});
