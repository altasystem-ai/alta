// The section "Restart after a power cut" of Settings › This Mac: its words in both languages, addressing nobody, and
// what each row says of the state the server read.
import { describe, expect, it } from "vitest";
import { addressWords } from "@alta/core/charts/chart";
import { RESTART_KEYS, restartRow } from "../src/system/RestartSection";
import { restartWords } from "../src/system/strings-restart";

const { en, fr } = restartWords.tables as Record<"en" | "fr", Record<string, string>>;
const NOTHING = { power: "off", filevault: "on", autologin: "off", app: "off" };

describe("the words of the restart", () => {
  it("the same keys, none empty, nobody addressed", () => {
    expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
    for (const k of Object.keys(en)) {
      expect(en[k].trim() && fr[k].trim(), k).toBeTruthy();
      const a = addressWords({ en: en[k], fr: fr[k] });
      expect([...a.en, ...a.fr], k).toEqual([]);
    }
  });
});

describe("a row", () => {
  it("is as wanted for FileVault off and the three others on", () => {
    const all = { power: "on", filevault: "off", autologin: "on", app: "on" };
    expect(RESTART_KEYS.every(k => restartRow(all, k).ok)).toBe(true);
    expect(RESTART_KEYS.some(k => restartRow(NOTHING, k).ok)).toBe(false);
  });
  it("says that automatic login waits for FileVault, and a state it does not know as unread", () => {
    expect(restartRow(NOTHING, "autologin").word).toBe("autologin.waits");
    expect(restartRow({ ...NOTHING, filevault: "off" }, "autologin").word).toBe("autologin.off");
    expect(restartRow({ ...NOTHING, power: "later" }, "power").word).toBe("unknown");
  });
});
