// Every changeset names packages this repository has: one that names another stops the release job on main.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "..");
const json = (dir: string) => JSON.parse(readFileSync(join(ROOT, dir, "package.json"), "utf8"));
const packages: string[] = (json(".").workspaces as string[]).flatMap(w => (w.endsWith("/*")
  ? readdirSync(join(ROOT, w.slice(0, -2)), { withFileTypes: true }).filter(d => d.isDirectory() && existsSync(join(ROOT, w.slice(0, -2), d.name, "package.json"))).map(d => `${w.slice(0, -2)}/${d.name}`)
  : [w])).map(d => json(d).name);

it("every changeset raises packages of this repository, by a known step", () => {
  const files = readdirSync(join(ROOT, ".changeset")).filter(f => f.endsWith(".md") && f !== "README.md");
  for (const f of files) {
    const head = /^---\n([^]*?)\n---\n/.exec(readFileSync(join(ROOT, ".changeset", f), "utf8"));
    expect(head, `${f} has a head`).not.toBeNull();
    for (const line of head![1].split("\n").filter(Boolean)) {
      const m = /^["']?([^"':]+)["']?: (major|minor|patch)$/.exec(line);
      expect(m, `${f}: ${line}`).not.toBeNull();
      expect(packages, `${f}: ${m![1]} is not a package of this repository`).toContain(m![1]);
    }
  }
});
