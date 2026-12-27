// The chart briefing (modules/briefing): what its scripts hold whatever a mail says, and one brief from its text to the
// owner. Fake programs, a temporary home, no network.
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { chartAt } from "./helpers/charts";

const MODULE = join(import.meta.dirname, "..", "modules/briefing");
const OUTPUT = join(import.meta.dirname, "..", "engine/scripts/run/alta-output");
const program = (path: string, text: string) => { writeFileSync(path, text); chmodSync(path, 0o755); return path; };
const READING = /^mcp__claude_ai_(Gmail|Google_Calendar)__(get|list|search)_\*$/;

describe("mails and events are read through Claude's connectors with their reading tools only", () => {
  it.each([["briefing-collect.sh", 6], ["bedtime-collect.sh", 6], ["away-collect.sh", 3]] as const)("%s", (name, tools) => {
    const names = readFileSync(join(MODULE, name), "utf8").match(/"mcp__[^"]+"/g)!.map(t => t.slice(1, -1));
    expect(names).toHaveLength(tools);
    for (const t of names) expect(t).toMatch(READING);
  });
});


describe("one brief from its text to the owner (brief.py)", () => {
  const ENTRY = "Morning brief";
  /** A home where the chart is installed, with fake programs: the owner's choices, a browser, a tablet, a voice and the runtime. */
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
    program(join(bin, "openclaw"), `#!/usr/bin/env python3\nimport json,os,sys\na=sys.argv[1:]\nif a[:2]==["channels","status"]: print(json.dumps({"channels":{"whatsapp":{"self":{"e164":"+33600000000"}}}})); sys.exit()\nopen("${said}","a").write("openclaw "+json.dumps(a)+"\\n")\nassert os.path.getsize(a[a.index("--media")+1])\nsys.exit(int(open("${h}/refuse").read() or 1) if os.path.exists("${h}/refuse") else 0)\n`);
    // The browser prints one page; the shell program gathers the inputs.
    const browser = program(join(bin, "browser"), `#!/usr/bin/env python3\nimport sys\nopen(next(a[15:] for a in sys.argv if a.startswith("--print-to-pdf=")),"w").write("/Type /Page\\n")\n`);
    mkdirSync(join(h, ".local/state/alta/charts/briefing"), { recursive: true });
    writeFileSync(join(h, ".local/state/alta/charts/briefing/release.json"), JSON.stringify({ folder: MODULE }));
    program(join(bin, "zsh"), `#!/bin/sh\ncase "$1" in\n*collect.sh) echo "# Inputs: 09:00 dentist" > "${h}/inputs.md"; echo "${h}/inputs.md" ;;\nesac\n`);
    const voice = program(join(bin, "voice"), `#!/bin/sh\ncp "$1" "$2"\n`);
    const env = { PATH: `${bin}:/usr/bin:/bin:/usr/local/bin`, HOME: h, BRIEF_VOICE: voice, ALTA_CHROME: browser, ALTA_OUTPUT: OUTPUT };
    const day = new Date().toISOString().slice(0, 10);
    const dir = join(h, ".local/share/morning-briefing", day);
    const run = (step: string) => spawnSync("python3", ["-I", join(MODULE, "brief.py"), step, "morning"], { encoding: "utf8", env });
    /** What the agent does: `start` of alta-output names the file, it writes its sections there. */
    const write = (sections: object) => {
      const asked = spawnSync(OUTPUT, ["start", "briefing", "morning"], { encoding: "utf8", env });
      const file = /to (\/\S+\.json)$/m.exec(asked.stdout)?.[1];
      if (!file) throw new Error(asked.stdout + asked.stderr);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, JSON.stringify({ sections }));
    };
    const calls = () => (existsSync(said) ? readFileSync(said, "utf8").trim().split("\n") : []);
    const sent = () => calls().filter(x => x.startsWith("openclaw ")).map(x => JSON.parse(x.slice(9)) as string[]);
    const notes = () => readFileSync(join(h, ".openclaw/workspace/memory", `${day}.md`), "utf8");
    return { h, day, dir, run, write, calls, sent, notes };
  }
  const BRIEF = { agenda: { items: [{ time: "09:00", text: "Dentist" }] }, focus: { text: "One mail to answer.", say: "Good morning. Alta is here." } };
  const after = (argv: string[], flag: string) => argv[argv.indexOf(flag) + 1];

  it("start gives the inputs, what the agent remembers, and the command that says what to write", () => {
    const r = home({}).run("start");
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toContain(`WRITE ${OUTPUT} start briefing morning\n`);
    expect(r.stdout).toContain("09:00 dentist");
    expect(r.stdout).toContain("The owner likes short sentences.");
  });

  it("finish delivers the page and notes it; with no audio brief nothing is sent", () => {
    const m = home({});
    m.write(BRIEF);
    const r = m.run("finish");
    expect(r.status, r.stdout + r.stderr).toBe(0);
    expect(r.stdout).toMatch(/^WRITTEN OK .*\nAUDIO NONE .*\nNOTES OK /);
    expect(m.calls().some(x => x.startsWith("rmapi put "))).toBe(true);
    expect(m.sent()).toEqual([]);
    expect(m.notes()).toContain("09:00 Dentist. One mail to answer.");
    expect(m.run("start").stdout).toMatch(/^ALREADY /);
  });

  it("the audio brief goes to the owner's own address, once, and the address is never printed", () => {
    for (const [channel, who, ext] of [["telegram", "4242", ".ogg"], ["whatsapp", "+33600000000", ".ogg"], ["slack", "U77", ".mp3"], ["discord", "99", ".ogg"]]) {
      const m = home({ audio: "local", audio_channel: channel, tts_respell: "Alta=Halta" }, { telegram: { who: "4242" }, slack: { who: "U77" }, discord: { who: "99" } });
      m.write(BRIEF);
      const r = m.run("finish");
      expect(r.status, r.stdout + r.stderr).toBe(0);
      expect(r.stdout).toContain(`AUDIO OK sent on ${channel}`);
      expect(r.stdout + r.stderr).not.toContain(who);
      m.run("finish");
      expect(m.sent()).toHaveLength(1);
      const [argv] = m.sent();
      expect([after(argv, "--channel"), after(argv, "--target")]).toEqual([channel, ["slack", "discord"].includes(channel) ? `user:${who}` : who]);
      expect(after(argv, "--media").endsWith(ext)).toBe(true);
      expect(existsSync(after(argv, "--media"))).toBe(false);
      expect(readFileSync(join(m.dir, "spoken.txt"), "utf8")).toContain("Halta is here");
    }
  }, 60_000);

  it("a failed audio brief leaves the written one delivered, and is tried again alone", () => {
    const m = home({ audio: "local", audio_channel: "telegram" });
    m.write(BRIEF);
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

  it("an audio brief the channel did not confirm in time is never sent a second time, and it is said", () => {
    const m = home({ audio: "local", audio_channel: "telegram" });
    m.write(BRIEF);
    writeFileSync(join(m.h, "refuse"), "124"); // the exit code brief.py gives to a command that is too long
    for (let i = 0; i < 2; i++) expect(m.run("finish").stdout).toContain("AUDIO FAIL telegram did not confirm it in time: it may have left, so it is not sent again");
    expect(m.sent()).toHaveLength(1);
  });

  it("a channel that is not connected is said, and a brief already on the tablet is left alone", () => {
    const m = home({ audio: "local", audio_channel: "telegram" }, {});
    m.write(BRIEF);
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
  const c = chartAt(join(MODULE, "chart.json"));
  const ids = (v: string) => c.values[v].choices.map((x: { id: string }) => x.id);
  it("the tablets take the page, the channels take the audio, and neither list holds the other", () => {
    expect(ids("delivery-target")).toEqual(["remarkable", "ipad", "email", "kindle"]);
    // Announced, never picked.
    expect(c.values["delivery-target"].choices.filter((x: any) => x.soon).map((x: any) => x.id)).toEqual(["kindle"]);
    expect(ids("audio-channel")).toEqual(["none", "telegram", "whatsapp", "slack", "discord"]);
    // Both are asked in the words of the chart; what a provider brings is never written by hand.
    expect(Object.values(c.needs).map((n: any) => n.from)).toEqual(["$audio-channel", "$audio"]);
    expect(Object.keys(c.signins)).toEqual(["remarkable"]);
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
