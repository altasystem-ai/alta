// What the server reads of a project's folder with git starts no program the folder's own configuration names
// (server/sessions/git.mjs `readGit`), whoever reads: a session, an agent's project tool, a team's run. The real git, in
// a temporary folder.
import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const dir = realpathSync(mkdtempSync(join(tmpdir(), "alta-git-"))), ran = join(dir, "..", `${dir.split("/").pop()}-ran`);
// What the server gives git, noted before the git of this machine takes it.
const shim = mkdtempSync(join(tmpdir(), "alta-git-shim-")), asked = join(shim, "asked");
writeFileSync(join(shim, "git"), `#!/bin/sh\nprintf '%s\\n' "$*" >> "${asked}"\nPATH="${process.env.PATH}" exec git "$@"\n`);
chmodSync(join(shim, "git"), 0o755);
process.env.ALTA_BIN_PATH = `${shim}:${process.env.PATH}`;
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

  it("starts no filter the folder's configuration names, and keeps the owner's own", async () => {
    const mark = `${ran}-filter`;
    git("config", "filter.x.y.clean", `touch "${mark}"; cat`);
    writeFileSync(join(dir, ".gitattributes"), "*.txt filter=x.y\n");
    writeFileSync(join(dir, "a.txt"), "b\n");
    const { changes, filtersOff, readGit } = await import("../server/sessions/git.mjs" as any);
    expect((await changes(dir)).files).toEqual([{ path: "a.txt", added: 1, removed: 1 }]);
    expect((await readGit(dir, ["status", "--porcelain"])).stdout).toContain(" M a.txt");
    expect(existsSync(mark)).toBe(false);
    // The options each read of the files got: the folder's filter off, whatever git is on this machine.
    const reads = readFileSync(asked, "utf8").split("\n").filter(l => / (diff|status) /.test(l)).slice(-2);
    for (const l of reads) expect(l).toContain("-c filter.x.y.clean= -c filter.x.y.process= -c filter.x.y.required=false");
    // The filter does run for a command of the owner's own: the test says something.
    git("add", "a.txt");
    expect(existsSync(mark)).toBe(true);
    // Pure: the owner's configuration is theirs; a name an option cannot say stops the read.
    expect(filtersOff("global\0filter.lfs.clean\0system\0filter.lfs.required\0")).toEqual([]);
    expect(filtersOff("global\0filter.lfs.clean\0local\0filter.lfs.clean\0")).toEqual(["-c", "filter.lfs.clean=", "-c", "filter.lfs.process=", "-c", "filter.lfs.required=false"]);
    expect(filtersOff("worktree\0filter.a=b.clean\0")).toBeNull();
    git("config", "filter.a=b.clean", "cat");
    expect(await readGit(dir, ["status", "--porcelain"])).toMatchObject({ code: -1, stdout: "" });
  });

  it("is how every reader of a project's folder reads it", () => {
    for (const f of ["server/alta-mcp/tools/projects.mjs", "server/exec/project-run.mjs"]) {
      const text = readFileSync(join(import.meta.dirname, "..", f), "utf8");
      expect(text, f).toContain("readGit(path, args");
      expect(text, f).not.toContain('bin("git")');
    }
  });
});
