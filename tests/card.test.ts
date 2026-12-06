// The plan card as the page reads it (core/runs/card.ts): its short list, and a run's report lines in words.
import { describe, expect, it } from "vitest";
import { cardItems, cardText, failReasons, knownActivity, knownReason, reportLine } from "../core/runs/card";
import { readFileSync } from "node:fs";

describe("report lines in words", () => {
  it("strips the engine's code prefix: kind, sub-step id and its short name", () => {
    expect(reportLine("OK    R10 openclaw-in   the model answers")).toEqual({ mark: "ok", text: "The model answers" });
    expect(reportLine("  OK    R7 provider      provider set")).toEqual({ mark: "ok", text: "Provider set" });
    expect(reportLine("  DIFF  1 operator       workspace, links and Gateway entry of operator")).toEqual({ mark: "todo", text: "Workspace, links and Gateway entry of operator" });
    expect(reportLine("FAIL  O4 config   differs from this install, never rewritten")).toEqual({ mark: "fail", text: "Differs from this install, never rewritten" });
    expect(reportLine("WARN  W ghost         module not found")).toEqual({ mark: "warn", text: "Module not found" });
    // No padding after the where: only the id goes.
    expect(reportLine("OK R10 the model answers").text).toBe("The model answers");
  });
  it("Homebrew's lines and plain lines", () => {
    expect(reportLine("==> Downloading ollama")).toEqual({ mark: "note", text: "Downloading ollama" });
    expect(reportLine("Error: no such formula")).toEqual({ mark: "fail", text: "No such formula" });
    expect(reportLine("base install started")).toEqual({ mark: "note", text: "Base install started" });
  });
});

describe("what stopped a run", () => {
  it("the engine's FAIL lines first; else the FAIL lines of the log and the error, colours stripped, each once", () => {
    expect(failReasons({ result: { fails: [{ text: "one topic per agent: failed" }, { text: "links point elsewhere" }] } }))
      .toEqual({ reasons: ["One topic per agent: failed", "Links point elsewhere"], engine: true });
    const disk = "\u001b[31m  FAIL\u001b[0m Only 17 GB free on the disk, 20 GB needed. Free some space, then run this command again.";
    expect(failReasons({ log: [{ msg: "base install started" }, { msg: disk }], result: { error: "FAIL Only 17 GB free on the disk, 20 GB needed. Free some space, then run this command again." } }))
      .toEqual({ reasons: ["Only 17 GB free on the disk, 20 GB needed. Free some space, then run this command again."], engine: false });
    expect(failReasons({ result: { error: "Homebrew could not install Ollama" } })).toEqual({ reasons: [], engine: false });
  });
});

describe("the card's short list", () => {
  it("items first, else one per line of writes; texts in the player's language", () => {
    expect(cardItems({ items: [{ name: "Postgres", what: { en: "where memories live", fr: "là où vivent les souvenirs" } }], writes: ["x"] })).toHaveLength(1);
    expect(cardItems({ writes: ["a", { en: "b", fr: "bé" }] })).toEqual([{ name: "a" }, { name: { en: "b", fr: "bé" } }]);
    expect(cardText({ en: "b", fr: "bé" }, "fr")).toBe("bé");
    expect(cardText({ en: "b" }, "fr")).toBe("b");
    expect(cardText(undefined, "en")).toBe("");
  });
});

describe("known reasons, said in the player's language", () => {
  it("reads the program's words as a key and its values; unknown words give null", () => {
    expect(knownReason("Only 17 GB free on the disk, 20 GB needed. Free some space, then run this command again.")).toEqual({ key: "disk", vars: { free: "17", need: "20" } });
    expect(knownReason("write failed: No space left on device")).toEqual({ key: "diskFull" });
    expect(knownReason("curl: (6) Could not resolve host: formulae.brew.sh")).toEqual({ key: "network" });
    expect(knownReason("sudo: 1 incorrect password attempt")).toEqual({ key: "password" });
    expect(knownReason("mkdir: /opt/x: Permission denied")).toEqual({ key: "permission" });
    expect(knownReason("agents.list: existing entries point elsewhere, never replaced")).toEqual({ key: "conflict" });
    expect(knownReason("One topic per agent: failed (FAKE_ALTA_STEP_FAIL)")).toBeNull();
    // A short name kept for Alta System: the engine's line now, and its older wording with a rule id and options.
    expect(knownReason("slug 'alta' is reserved for Alta System's own install: choose another short name (your first name, for example)")).toEqual({ key: "reservedName" });
    expect(knownReason("slug 'alta' is reserved for Alta System (R-038 point 5); --company (or ALTA_BOOTSTRAP_COMPANY=1) for its own install")).toEqual({ key: "reservedName" });
    // The engine's own words under Details never carry a rule id.
    expect(failReasons({ result: { fails: [{ text: "slug 'alta' is reserved for Alta System (R-038 point 5); pick another" }] } }).reasons).toEqual(["Slug 'alta' is reserved for Alta System; pick another"]);
  });
  it("Ollama not answering is a reason; a line that only names Ollama (a log file, a download) is not", () => {
    expect(knownReason("Ollama does not answer on 127.0.0.1:11434 after 90 s (launchctl print gui/501/x)")).toEqual({ key: "ollama" });
    expect(knownReason("Error: could not connect to ollama server, run 'ollama serve' to start it")).toEqual({ key: "ollama" });
    expect(knownReason("downloading qwen3:4b in the background (log: ~/Library/Logs/alta-ollama-pull.log)")).toBeNull();
    expect(knownReason("waiting for qwen3:4b to finish downloading (log: ~/Library/Logs/alta-ollama-pull.log)")).toBeNull();
  });
});

describe("what a run is doing, while it runs", () => {
  it("the local model downloading, with the program's own percentage when it gives one", () => {
    expect(knownActivity(reportLine("OK    R2 model   downloading qwen3:4b in the background (log: ~/Library/Logs/alta-ollama-pull.log)").text)).toEqual({ key: "model" });
    expect(knownActivity(reportLine("  waiting for qwen3:4b to finish downloading (log: ~/Library/Logs/alta-ollama-pull.log)").text)).toEqual({ key: "model" });
    expect(knownActivity(reportLine("  downloading the local model qwen3:4b: 45%").text)).toEqual({ key: "model", pct: 45 });
    expect(knownActivity("pulling 3e4cb1417446:  12% ▕██  ▏ 300 MB/2.5 GB")).toEqual({ key: "model", pct: 12 });
    expect(knownActivity(reportLine("==> Downloading https://ghcr.io/v2/homebrew/core/oniguruma").text)).toEqual({ key: "download" });
    expect(knownActivity("✔ Bottle oniguruma (6.9.10)")).toBeNull();
    expect(knownActivity("The model answers")).toBeNull();
  });
  it("every phrase in English and in French", () => {
    for (const lang of ["en", "fr"]) {
      const copy = JSON.parse(readFileSync(`content/copy/${lang}/runs.json`, "utf8"));
      for (const k of ["model", "model.pct", "download", "download.pct"]) expect(copy[`run.doing.${k}`], `${lang} run.doing.${k}`).toBeTruthy();
      for (const k of ["openedGone", "openAgain", "backToChoice"]) expect(copy[`run.${k}`], `${lang} run.${k}`).toBeTruthy();
    }
  });
  it("every key has its sentence in English and in French", () => {
    for (const lang of ["en", "fr"]) {
      const copy = JSON.parse(readFileSync(`content/copy/${lang}/runs.json`, "utf8"));
      for (const k of ["disk", "diskFull", "network", "password", "permission", "ollama", "conflict", "missing", "other"]) expect(copy[`run.why.${k}`], `${lang} run.why.${k}`).toBeTruthy();
    }
  });
});
