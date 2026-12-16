// The release tester (qa/tester): how it reads Codex's answer, when a flow counts as played, the report's three parts.
import { describe, expect, it } from "vitest";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const { readResult, judge, reportMarkdown, flowPrompt, flowEnv, install } = await import("../qa/tester/lib.mjs" as any);

const played = { status: "played", summary: "bot answered", steps: [{ action: "sent ping", saw: "pong" }], proof: { final_screen_text: "pong", screenshots: ["end.png"] }, not_tried: [], gesture: "" };

describe("release tester", () => {
  it("reads a broken answer as a failure, never as played", () => {
    expect(readResult("not json").status).toBe("failed");
    expect(readResult(JSON.stringify({ status: "great" })).status).toBe("failed");
    expect(readResult(JSON.stringify(played)).status).toBe("played");
  });

  it("counts played only with a screenshot on disk and the final screen's text", () => {
    const dir = mkdtempSync(join(tmpdir(), "tester-"));
    expect(judge(readResult(JSON.stringify(played)), dir).status).toBe("failed");
    writeFileSync(join(dir, "end.png"), "x");
    expect(judge(readResult(JSON.stringify(played)), dir).status).toBe("played");
    expect(judge(readResult(JSON.stringify({ ...played, proof: { final_screen_text: " ", screenshots: ["end.png"] } })), dir).status).toBe("failed");
  });

  it("writes the three parts, and passes only when every flow was played", () => {
    const ok = { flow: "telegram", ...played };
    const blocked = { flow: "whatsapp", ...played, status: "blocked", summary: "QR not scanned", not_tried: ["the link"], gesture: "scan the QR code" };
    const one = reportMarkdown({ version: "1.0.0", startedAt: "t", flows: [ok] });
    expect(one.pass).toBe(true);
    const two = reportMarkdown({ version: "1.0.0", startedAt: "t", flows: [ok, blocked] });
    expect(two.pass).toBe(false);
    for (const h of ["## Played to the end", "## Not tried, or not to the end", "## Gesture awaited"]) expect(two.markdown).toContain(h);
    expect(two.markdown).toContain("scan the QR code");
    expect(reportMarkdown({ version: "1", startedAt: "t", flows: [] }).pass).toBe(false);
  });

  it("fills every placeholder of each flow's prompt", () => {
    for (const f of ["telegram", "whatsapp", "claude-renew"]) expect(flowPrompt(f, { version: "1.0.0", out: "/tmp/x", bot: "" })).not.toMatch(/\{\{\w+\}\}/);
  });

  it("runs Telegram on a separate OpenClaw profile, the other flows on the usual one", () => {
    expect(flowEnv("telegram").OPENCLAW_PROFILE).toBeTruthy();
    expect(flowEnv("whatsapp")).toEqual({});
  });

  it("does not copy the installed app over itself", () => {
    const calls: string[] = [];
    install("/Applications/Alta OS.app", { run: (cmd: string) => { calls.push(cmd); return { status: 0, stdout: "" }; } });
    expect(calls.filter(c => c.endsWith("/rm") || c.endsWith("/ditto"))).toEqual([]);
  });
});
