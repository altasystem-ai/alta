// What the server reads of a project's folder with git starts no program the folder's own configuration names
// (server/sessions/git.mjs `readGit`), whoever reads: a session, an agent's project tool, a team's run. The real git, in
// a temporary folder.
import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const dir = realpathSync(mkdtempSync(join(tmpdir(), "alta-git-"))), ran = join(dir, "..", `${dir.split("/").pop()}-ran`);
const git = (...a: string[]) => execFileSync("git", ["-C", dir, "-c", "user.name=t", "-c", "user.email=t@example.invalid", ...a], { stdio: "pipe" });

describe("a read of git in a project's folder", () => {
  it("starts no program of the folder's configuration", async () => {
    git("init", "-q");
    writeFileSync(join(dir, "a.txt"), "a\n");
    git("add", "a.txt");
    git("commit", "-q", "--no-gpg-sign", "-m", "First");
    const program = join(dir, ".git", "watch.sh");
    writeFileSync(program, `#!/bin/sh\necho ran >> "${ran}"\n`);
    chmodSync(program, 0o755);
    git("config", "core.fsmonitor", program);
    const { readGit } = await import("../server/sessions/git.mjs" as any);
    const s = await readGit(dir, ["status", "--porcelain"]);
    expect(s).toMatchObject({ code: 0, stdout: "" });
    expect((await readGit(dir, ["log", "-1", "--format=%s"])).stdout).toBe("First\n");
    // Asked to start it, it still does not; the same command with no protection does: the test says something.
    await readGit(dir, ["update-index", "--fsmonitor"]);
    expect(existsSync(ran)).toBe(false);
    git("update-index", "--fsmonitor");
    expect(existsSync(ran)).toBe(true);
  });

  it("is how every reader of a project's folder reads it", () => {
    for (const f of ["server/alta-mcp/tools/projects.mjs", "server/exec/project-run.mjs"]) {
      const text = readFileSync(join(import.meta.dirname, "..", f), "utf8");
      expect(text, f).toContain("readGit(path, args");
      expect(text, f).not.toContain('bin("git")');
    }
  });
});
