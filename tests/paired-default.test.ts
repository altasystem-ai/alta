// RFC 0041: a system chart's channel need, bound to a channel whose person is paired, generates the step that tells the
// runtime where automatic messages go; nothing else does.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { bind, bindsRuntime, provider, RUNTIME_BOUND_CHANNELS } from "../core/charts/needs";
import { expandChart } from "../core/charts/bindings";
import type { Chart } from "../core/charts/chart";
import { REF_HOSTS } from "../core/platform/platform";

const ROOT = join(import.meta.dirname, "..");
const OS = JSON.parse(readFileSync(join(ROOT, "engine/chart.json"), "utf8")) as Chart;
const TEAM = JSON.parse(readFileSync(join(ROOT, "agents/chart.json"), "utf8")) as Chart;
const mac = REF_HOSTS.local;
const partOf = (c: Chart, channel: string) =>
  expandChart(c, bind(c, { owner: { mind: "local" }, picked: { channel } }, mac)).parts!.find(p => p.id === "bind-need-channel");

describe("the default destination of automatic messages (RFC 0041)", () => {
  it("the channels whose owner is known are the ones bound (paired by a code, chosen, or the linked number); the inbox is not", () => {
    expect(RUNTIME_BOUND_CHANNELS).toEqual(["telegram", "whatsapp", "slack", "discord"]);
    expect(bindsRuntime(provider("telegram"))).toBe(false);
    expect(bindsRuntime(provider("telegram"), true)).toBe(true);
    expect(bindsRuntime(provider("whatsapp"), true)).toBe(true);
  });

  it("the system chart bound to Telegram: one step after the pairing, proven by channel { state: default }", () => {
    const p = partOf(OS, "telegram")!;
    expect(p).toMatchObject({
      do: "runtime.bind", args: { kind: "channel", provider: "need:channel", primary: true }, undo: "command",
      title: { en: "Send automatic messages on Telegram", fr: "Envoyer les messages automatiques sur Telegram" },
      proof: [{ type: "channel", id: "telegram", state: "default" }],
    });
    expect(p.requires).toContain("signin:need-telegram-pair");
    // WhatsApp has no pairing: after the QR code.
    expect(partOf(OS, "whatsapp")).toMatchObject({ proof: [{ type: "channel", id: "whatsapp", state: "default" }], requires: expect.arrayContaining(["signin:need-whatsapp"]) });
    expect(partOf(OS, "slack")?.proof).toEqual([{ type: "channel", id: "slack", state: "default" }]);
  });

  it("no step for the inbox, or for a chart that is not the system chart", () => {
    expect(partOf(OS, "inbox")).toBeUndefined();
    expect(partOf(TEAM, "telegram")).toBeUndefined();
  });

  it("one default destination: the alert need, a channel too, generates no second step", () => {
    const c = expandChart(OS, bind(OS, { owner: { mind: "local" }, picked: { channel: "telegram", alert: "telegram" } }, mac));
    expect(c.parts!.filter(p => p.do === "runtime.bind" && (p.args as any)?.kind === "channel").map(p => p.id)).toEqual(["bind-need-channel"]);
  });

  it("a part that requires the channel need still waits for the pairing, not for this step", () => {
    const c = expandChart(OS, bind(OS, { owner: { mind: "local" }, picked: { channel: "telegram" } }, mac));
    for (const p of c.parts!) expect(p.requires ?? []).not.toContain("bind-need-channel");
  });
});
