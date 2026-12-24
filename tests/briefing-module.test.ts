// The chart briefing (modules/briefing): what its scripts hold whatever a mail says, and one brief from its text to the
// owner. Fake programs, a temporary home, no network.
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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


describe("one brief from its text to the owner (brief.py)", () => {
  const ENTRY = "Morning brief";
  /** A home with fake programs: the owner's choices, a browser, a tablet, a voice and the runtime. */
  function home(choices: Record<string, string>, paired: object = { telegram: { who: "4242" } }) {
    const h = mkdtempSync(join(tmpdir(), "alta-brief-"));
    const bin = join(h, ".local/bin"), said = join(h, "said");
    mkdirSync(bin, { recursive: true });
    mkdirSync(join(h, ".openclaw/workspace"), { recursive: true });
    mkdirSync(join(h, ".local/state/alta"), { recursive: true });
    writeFileSync(join(h, ".local/state/alta/paired.json"), JSON.stringify(paired));
    writeFileSync(join(h, ".openclaw/workspace/MEMORY.md"), "The owner likes short sentences.\n");
    writeFileSync(join(h, "choices.json"), JSON.stringify({ timezone: "UTC", ...choices }));
    program(join(bin, "alta-hook"), `#!/usr/bin/env python3\nimport json,sys\na=sys.argv[1:]\nif a[0]=="param": print(json.load(open("${h}/choices.json")).get(a[2],""))\nelif a[:3]==["run","briefing","title"]: print("Brief of "+a[4])\n`);
    program(join(bin, "rmapi"), `#!/bin/sh\necho "rmapi $*" >> "${said}"\n[ "$1" = ls ] && cat "${h}/tablet" 2>/dev/null\nexit 0\n`);
    program(join(bin, "openclaw"), `#!/usr/bin/env python3\nimport json,os,sys\na=sys.argv[1:]\nif a[:2]==["channels","status"]: print(json.dumps({"channels":{"whatsapp":{"self":{"e164":"+33600000000"}}}})); sys.exit()\nopen("${said}","a").write("openclaw "+json.dumps(a)+"\\n")\nassert os.path.getsize(a[a.index("--media")+1])\nsys.exit(1 if os.path.exists("${h}/refuse") else 0)\n`);
    // The two shell programs around it: one gathers the inputs, the other makes the page and hands it to the tablet.
    program(join(bin, "zsh"), `#!/bin/sh\ncase "$1" in\n*collect.sh) echo "# Inputs: 09:00 dentist" > "${h}/inputs.md"; echo "${h}/inputs.md" ;;\n*render.sh) rmapi put "$3.pdf" "$4" to "$BRIEFING_DELIVERY_TARGET"; echo "$3.pdf" ;;\nesac\n`);
    const voice = program(join(bin, "voice"), `#!/bin/sh\ncp "$1" "$2"\n`);
    const env = { PATH: `${bin}:/usr/bin:/bin:/usr/local/bin`, HOME: h, BRIEF_VOICE: voice };
    const day = new Date().toISOString().slice(0, 10);
    const dir = join(h, ".local/share/morning-briefing", day);
    const run = (step: string) => spawnSync("python3", ["-I", join(MODULE, "brief.py"), step, "morning"], { encoding: "utf8", env });
    const write = (files: Record<string, string>) => { mkdirSync(dir, { recursive: true }); for (const [n, x] of Object.entries(files)) writeFileSync(join(dir, n), x); };
    const calls = () => (existsSync(said) ? readFileSync(said, "utf8").trim().split("\n") : []);
    const sent = () => calls().filter(x => x.startsWith("openclaw ")).map(x => JSON.parse(x.slice(9)) as string[]);
    const notes = () => readFileSync(join(h, ".openclaw/workspace/memory", `${day}.md`), "utf8");
    return { h, day, dir, run, write, calls, sent, notes };
  }
  const FILES = { "body.html": "<h1>Today</h1>", "summary.txt": "Two meetings.\nOne mail to answer.", "speech.txt": "Good morning. Alta is here." };
  const after = (argv: string[], flag: string) => argv[argv.indexOf(flag) + 1];

  it("start names the files to write and gives what the agent remembers; the spoken text only with an audio brief", () => {
    const quiet = home({}).run("start");
    expect(quiet.status, quiet.stderr).toBe(0);
    expect(quiet.stdout).toContain("body.html");
    expect(quiet.stdout).toContain("09:00 dentist");
    expect(quiet.stdout).toContain("The owner likes short sentences.");
    expect(quiet.stdout).not.toContain("speech.txt");
    expect(home({ audio: "local", audio_channel: "telegram" }).run("start").stdout).toMatch(/^WRITE .*speech\.txt$/m);
    // A voice with no channel, or a channel with no voice, is no audio brief.
    expect(home({ audio: "local" }).run("start").stdout).not.toContain("speech.txt");
    expect(home({ audio: "elevenlabs", audio_channel: "telegram" }).run("start").stdout).toMatch(/^WRITE .*speech\.txt$/m);
  });

  it("finish delivers the page and notes it; with no audio brief nothing is sent", () => {
    const m = home({});
    m.write(FILES);
    const r = m.run("finish");
    expect(r.status, r.stdout + r.stderr).toBe(0);
    expect(r.stdout).toMatch(/^WRITTEN OK .*\nAUDIO NONE .*\nNOTES OK /);
    expect(m.calls().some(x => x.startsWith("rmapi put "))).toBe(true);
    expect(m.sent()).toEqual([]);
    expect(m.notes()).toContain("Two meetings. One mail to answer.");
    expect(m.run("start").stdout).toMatch(/^ALREADY /);
  });

  it("the audio brief goes to the owner's own address, once, and the address is never printed", () => {
    for (const [channel, who, ext] of [["telegram", "4242", ".ogg"], ["whatsapp", "+33600000000", ".ogg"], ["slack", "U77", ".mp3"], ["discord", "99", ".ogg"]]) {
      const m = home({ audio: "local", audio_channel: channel, tts_respell: "Alta=Halta" }, { telegram: { who: "4242" }, slack: { who: "U77" }, discord: { who: "99" } });
      m.write(FILES);
      const r = m.run("finish");
      expect(r.status, r.stdout + r.stderr).toBe(0);
      expect(r.stdout).toContain(`AUDIO OK sent on ${channel}`);
      expect(r.stdout + r.stderr).not.toContain(who);
      m.run("finish");
      expect(m.sent()).toHaveLength(1);
      const [argv] = m.sent();
      expect([after(argv, "--channel"), after(argv, "--target")]).toEqual([channel, who]);
      expect(after(argv, "--media").endsWith(ext)).toBe(true);
      expect(existsSync(after(argv, "--media"))).toBe(false);
      expect(readFileSync(join(m.dir, "spoken.txt"), "utf8")).toContain("Halta is here");
    }
  }, 60_000);

  it("a failed audio brief leaves the written one delivered, and is tried again alone", () => {
    const m = home({ audio: "local", audio_channel: "telegram" });
    m.write(FILES);
    writeFileSync(join(m.h, "refuse"), "");
    const first = m.run("finish");
    expect(first.status).toBe(1);
    expect(first.stdout).toMatch(/^WRITTEN OK .*\nAUDIO FAIL telegram did not take it/);
    rmSync(join(m.h, "refuse"));
    expect(m.run("finish").status).toBe(0);
    expect(m.calls().filter(x => x.startsWith("rmapi put "))).toHaveLength(1);
    expect(m.notes().split("\n").filter(x => x.includes(ENTRY))).toHaveLength(1);
    expect(m.notes()).toContain("audio brief: sent on telegram");
  });

  it("a channel that is not connected is said, and a brief already on the tablet is left alone", () => {
    const m = home({ audio: "local", audio_channel: "telegram" }, {});
    m.write(FILES);
    expect(m.run("finish").stdout).toContain("AUDIO FAIL telegram is not connected to the owner yet");
    const t = home({});
    writeFileSync(join(t.h, "tablet"), `[f]\tBrief of ${t.day}\n`);
    expect(t.run("start").stdout).toMatch(/^ALREADY /);
  });
});

it("choices that cannot be read stop the brief: nothing is made of the defaults", () => {
  const h = mkdtempSync(join(tmpdir(), "alta-brief-"));
  const hook = program(join(h, "hook"), "#!/bin/sh\necho 'FAIL no owner OS repo' >&2\nexit 1\n");
  const r = spawnSync("python3", ["-I", join(MODULE, "brief.py"), "start", "morning"], { encoding: "utf8", env: { PATH: process.env.PATH!, HOME: h, ALTA_HOOK: hook } });
  expect(r.status).toBe(1);
  expect(r.stdout).toMatch(/^FAIL the choice \w+ could not be read \(FAIL no owner OS repo\)/);
});

describe("the chart asks for the written brief, the audio brief and the times", () => {
  const c = JSON.parse(readFileSync(join(MODULE, "chart.json"), "utf8"));
  const ids = (v: string) => c.values[v].choices.map((x: { id: string }) => x.id);
  it("the tablets take the page, the channels take the audio, and neither list holds the other", () => {
    expect(ids("delivery-target")).toEqual(["remarkable", "ipad", "email", "kindle"]);
    // Announced, never picked.
    expect(c.values["delivery-target"].choices.filter((x: any) => x.soon).map((x: any) => x.id)).toEqual(["kindle"]);
    expect(ids("audio-channel")).toEqual(["none", "telegram", "whatsapp", "slack", "discord"]);
    expect(c.needs).toBeUndefined();
  });
  it("the voice is asked for an audio brief only, on this Mac or online", () => {
    expect(ids("audio")).toEqual(["local", "openai", "elevenlabs"]);
    expect(c.values.audio.when).toEqual({ value: "audio-channel", is: ids("audio-channel").slice(1) });
  });
  it("the times are proposed, and both automations belong to the main agent", () => {
    expect(c.values["morning-time"].default).toBe("07:00");
    for (const a of c.automations) {
      expect(a.agent).toBe("main");
      expect(c.parts.some((p: any) => p.do === "automation.enable" && p.args.key === a.key)).toBe(true);
    }
  });
});
