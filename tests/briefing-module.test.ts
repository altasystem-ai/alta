// The chart briefing (modules/briefing): what its scripts hold whatever a mail says, and the podcast's place in an
// episode while its clips are still being made. A fake `claude` and a fake voice, a temporary home, no network.
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const MODULE = join(import.meta.dirname, "..", "modules/briefing");
const program = (path: string, text: string) => { writeFileSync(path, text); chmodSync(path, 0o755); return path; };
const READING = /^mcp__claude_ai_(Gmail|Google_Calendar)__(get|list|search)_\*$/;

describe("mails and events are read through Claude's connectors with their reading tools only", () => {
  it.each(["mail", "calendar"])("the block %s", id => {
    const home = mkdtempSync(join(tmpdir(), "alta-briefing-"));
    const bin = join(home, "bin");
    mkdirSync(bin);
    program(join(bin, "claude"), `#!/bin/sh\nfor a in "$@"; do echo "$a"; done > "${home}/argv"\necho "one line"\n`);
    program(join(bin, "alta-hook"), "#!/bin/sh\n");
    const r = spawnSync("python3", ["-I", join(MODULE, "blocks", id, "collect.py"), "--date", "2026-12-22"],
      { encoding: "utf8", env: { PATH: `${bin}:/usr/bin:/bin:/usr/local/bin`, HOME: home } });
    expect(r.status, r.stderr).toBe(0);
    const argv = readFileSync(join(home, "argv"), "utf8").trim().split("\n");
    const allowed = argv.slice(argv.indexOf("--allowedTools") + 1);
    expect(allowed).toHaveLength(3);
    for (const t of allowed) expect(t).toMatch(READING);
  });
  it.each(["briefing-collect.sh", "bedtime-collect.sh"])("%s", name => {
    const names = readFileSync(join(MODULE, name), "utf8").match(/"mcp__[^"]+"/g)!.map(t => t.slice(1, -1));
    expect(names).toHaveLength(6);
    for (const t of names) expect(t).toMatch(READING);
  });
});

describe("the podcast keeps the listener's place", () => {
  function episode(delay: number) {
    const root = mkdtempSync(join(tmpdir(), "alta-podcast-"));
    const dir = join(root, "TEST");
    mkdirSync(dir);
    const items = Array.from({ length: 8 }, (_, i) => ({ title: `T${i + 1}`, topic: `t${i + 1}`, entities: [`e${i + 1}`], summary: "s", deep: "d" }));
    writeFileSync(join(dir, "items.json"), JSON.stringify({ intro: "i", outro: "o", items }));
    writeFileSync(join(root, "listener-me.json"), JSON.stringify({ channel: "telegram", target: "1" }));
    const tts = program(join(root, "tts"), `#!/bin/sh\nsleep ${delay}\necho audio > "$2"\necho "$2 duration=3s chunks=1"\n`);
    const env = { PATH: process.env.PATH!, HOME: root, MP_ROOT: root, MP_OUTBOX: join(root, "out"), MP_LISTENER: "me", MP_TTS: tts, MP_TZ: "UTC", MP_SPEECH: "x", MP_TTS_RESPELL: "a=a" };
    const run = (...args: string[]) => new Promise<string>((ok, no) => {
      const p = spawn("python3", ["-I", join(MODULE, "podcast-episode.py"), ...args], { env });
      let out = "", err = "";
      p.stdout.on("data", d => (out += d));
      p.stderr.on("data", d => (err += d));
      p.on("close", code => (code === 0 ? ok(out) : no(new Error(out + err))));
    });
    return { run, state: () => JSON.parse(readFileSync(join(dir, "state.json"), "utf8")), clip: (n: string) => existsSync(join(dir, "audio", `${n}.ogg`)) };
  }
  const titles = (out: string) => JSON.parse(out).actions.map((a: any) => a.params.message);

  it("a button pressed while the rest is being made is not forgotten", async () => {
    const e = episode(0.15);
    await e.run("build", "TEST", "--phase", "first");
    expect(titles(await e.run("start", "TEST"))).toHaveLength(4);
    const rest = e.run("build", "TEST", "--phase", "rest");
    while (!e.clip("item-04")) await new Promise(r => setTimeout(r, 20));
    expect(titles(await e.run("cb", "mp:next:TEST"))).toEqual(["4/8 · T4"]);
    await rest;
    expect(e.state()).toMatchObject({ cursor: 4, intro_sent: true });
    expect(Object.keys(e.state().audio)).toHaveLength(13);
    expect(titles(await e.run("cb", "mp:next:TEST"))).toEqual(["5/8 · T5"]);
  }, 30_000);
  it("two presses at once send two items", async () => {
    const e = episode(0);
    await e.run("build", "TEST");
    await e.run("start", "TEST");
    const two = await Promise.all([e.run("cb", "mp:next:TEST"), e.run("cb", "mp:next:TEST")]);
    expect(two.flatMap(titles).sort()).toEqual(["4/8 · T4", "5/8 · T5"]);
  }, 30_000);
});
