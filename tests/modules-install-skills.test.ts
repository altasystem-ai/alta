// A module's own install script copies the skills its folder holds into the main agent's skills, from where they are
// (`plugins/<plugin>/skills/<name>/`, or `skills/<name>/`): a script that looks elsewhere fails here, not on a machine.
// Each script runs for real, in a temporary home; the copy of an earlier version is replaced, never left empty.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, describe, expect, it } from "vitest";

const ROOT = resolve(__dirname, ".."), MODULES = join(ROOT, "modules");
const homes: string[] = [];
afterAll(() => homes.forEach(h => rmSync(h, { recursive: true, force: true })));

const dirs = (p: string) => (existsSync(p) ? readdirSync(p, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name) : []);
const script = (id: string) => join(MODULES, id, "scripts/install.sh");
/** The scripts that copy skills to the folder they are given (`--skills-dir`); one that starts a service is not run here. */
const copies = dirs(MODULES).filter(id => existsSync(script(id)) && /--skills-dir\)/.test(readFileSync(script(id), "utf8")));

/** Each skill folder of a module: its name and where it is. */
function skillsOf(id: string) {
  const root = join(MODULES, id), places = [join(root, "skills"), ...dirs(join(root, "plugins")).map(p => join(root, "plugins", p, "skills"))];
  return places.flatMap(p => dirs(p).map(name => ({ name, from: join(p, name) }))).filter(s => existsSync(join(s.from, "SKILL.md")));
}

function install(id: string, home: string) {
  const skills = join(home, "skills");
  mkdirSync(skills, { recursive: true });
  // The command of the engine that rhythms asks for is there on a machine: linked by the machine's own setup.
  mkdirSync(join(home, ".local/bin"), { recursive: true });
  symlinkSync(join(ROOT, "engine/scripts/run/alta-rhythm"), join(home, ".local/bin/alta-rhythm"));
  const r = spawnSync("zsh", [script(id)], { encoding: "utf8", env: { PATH: process.env.PATH, HOME: home, ALTA_SANDBOX: "1", ALTA_ENGINE: join(ROOT, "engine"), ALTA_OS_REPO: join(home, "none"), ALTA_WORKSHOP_SKILLS: skills } });
  return { skills, status: r.status, out: `${r.stdout}${r.stderr}` };
}
const newHome = () => { const h = mkdtempSync(join(tmpdir(), "alta-module-skills-")); homes.push(h); return h; };

describe("the skills a module's install script copies", () => {
  it("reads the modules that copy skills", () => expect(copies).toEqual(expect.arrayContaining(["briefing", "google", "library", "remarkable", "rhythms"])));

  it.each(copies)("%s: every skill of its folder is there after the install", id => {
    const got = install(id, newHome());
    expect(got.out).not.toMatch(/No such file/);
    expect(got.status, got.out).toBe(0);
    expect(skillsOf(id).length).toBeGreaterThan(0);
    for (const s of skillsOf(id)) expect(readFileSync(join(got.skills, s.name, "SKILL.md"), "utf8"), s.name).toBe(readFileSync(join(s.from, "SKILL.md"), "utf8"));
  });

  it("briefing: the copy of an earlier version is replaced, not emptied", () => {
    const home = newHome(), old = join(home, "skills/morning-briefing");
    mkdirSync(old, { recursive: true });
    writeFileSync(join(old, "SKILL.md"), "an earlier version\n");
    const got = install("briefing", home);
    expect(got.status, got.out).toBe(0);
    expect(readFileSync(join(old, "SKILL.md"), "utf8")).toContain("name: morning-briefing");
  });
});
