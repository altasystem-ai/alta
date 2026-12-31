// The section "Backup" of Settings › This Mac: its words in both languages, addressing nobody, and the age it says.
import { describe, expect, it } from "vitest";
import { addressWords } from "@alta/core/charts/chart";
import { ageWords } from "../src/system/BackupSection";
import { backupWords } from "../src/system/strings-backup";

const { en, fr } = backupWords.tables as Record<"en" | "fr", Record<string, string>>;

describe("the backup of this Mac", () => {
  it("the same keys, none empty, nobody addressed", () => {
    expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
    for (const k of Object.keys(en)) {
      expect(en[k].trim() && fr[k].trim(), k).toBeTruthy();
      const a = addressWords({ en: en[k], fr: fr[k] });
      expect([...a.en, ...a.fr], k).toEqual([]);
    }
  });
  it("says how old the last one is", () => {
    expect([null, 0.4, 7.2, 30, 72].map(h => ageWords("en", h))).toEqual(["None yet", "Less than an hour ago", "7 h ago", "30 h ago", "3 days ago"]);
    expect(ageWords("fr", 72)).toBe("Il y a 3 jours");
  });
});
