// The section "Paired devices" of Settings › This Mac: its words in both languages, addressing nobody, the link in the
// code, and the time it has left.
import { describe, expect, it } from "vitest";
import { addressWords } from "@alta/core/charts/chart";
import { pairingLink, timeLeft } from "../src/system/DevicesSection";
import { devicesWords } from "../src/system/strings-devices";

const { en, fr } = devicesWords.tables as Record<"en" | "fr", Record<string, string>>;

describe("the paired devices", () => {
  it("the same keys, none empty, nobody addressed", () => {
    expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
    for (const k of Object.keys(en)) {
      expect(en[k].trim() && fr[k].trim(), k).toBeTruthy();
      const a = addressWords({ en: en[k], fr: fr[k] });
      expect([...a.en, ...a.fr], k).toEqual([]);
    }
  });
  it("the code says where this Mac is", () => {
    const u = new URL(pairingLink({ origin: "https://mac.example.ts.net", code: "a_b-c" }));
    expect([u.protocol, u.searchParams.get("origin"), u.searchParams.get("code")]).toEqual(["alta:", "https://mac.example.ts.net", "a_b-c"]);
  });
  it("counts down, then is over", () => {
    const at = "2026-12-31T06:05:00Z", end = Date.parse(at);
    expect([300_000, 61_000, 900, 0, -5].map(ms => timeLeft(at, end - ms))).toEqual(["5:00", "1:01", "0:01", null, null]);
  });
});
