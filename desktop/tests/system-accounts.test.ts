// System › Accounts and Sources: the words of the page and its drawers have the same keys in English and French and
// address nobody; the rows of "which does what" and "an agent on its own" are the document's; the demo's plan of a
// change says what moves, and its agreement is refused (the demo machine changes nothing).
import { describe, expect, it } from "vitest";
import { addressWords } from "@alta/core/charts/chart";
import { accountsView, planRevisions } from "@altasystem/ui-core";
import { DEMO_CATALOG, DEMO_SYSTEM, demoBindingPlan, systemDemo } from "@altasystem/ui-core/testing";
import { t } from "../src/system/strings-accounts";
import { listIn } from "../src/system/accounts-words";

describe("the words of System's accounts and sources", () => {
  it("the same keys in both languages, none empty, nobody addressed", () => {
    const en = t.tables.en as Record<string, string>, fr = t.tables.fr as Record<string, string>;
    expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
    for (const k of Object.keys(en)) {
      expect(en[k].trim(), k).not.toBe("");
      expect(fr[k].trim(), k).not.toBe("");
      const a = addressWords({ en: en[k], fr: fr[k] });
      expect([...a.en, ...a.fr], k).toEqual([]);
    }
  });
  it("fill their {names} and say a list as a sentence", () => {
    expect(t("en", "change.follow.mind", { n: 2, provider: "Gemini" })).toBe("2 agents think with Gemini");
    expect(t("fr", "change.agree", { provider: "Gemini" })).toBe("Passer à Gemini");
    expect(listIn("en", ["Alta OS", "Briefs", "Rhythms"])).toBe("Alta OS, Briefs, and Rhythms");
    expect(listIn("fr", ["Alta OS", "Briefs"])).toBe("Alta OS et Briefs");
  });
});

describe("which does what", () => {
  it("reads the document's defaults, and the agents that keep their own with why", () => {
    const v = accountsView(DEMO_SYSTEM, DEMO_CATALOG);
    expect(v.defaults.map(d => [d.kind, d.provider, d.tier])).toEqual([["mind", "claude", "strong"], ["channel", "telegram", undefined], ["embeddings", "ollama", undefined]]);
    expect(v.defaults[0].follow.map(f => f.ref)).toEqual(["machine/alta-os", "machine/briefing"]);
    expect(v.own).toMatchObject([{ ref: "default/core-agents", kind: "mind", provider: "gemini", why: "picked" }]);
  });
  it("the demo's plan says what moves; its agreement is refused", async () => {
    const plan = demoBindingPlan("mind", "gemini");
    expect(plan).toMatchObject({ from: "claude", signins: [], kept: [{ instance: "default/core-agents", why: "picked" }] });
    expect(plan.choices.find(c => c.provider === "claude")?.current).toBe(true);
    expect(plan.services[0].name).toBe("Gemini API");
    expect(Object.keys(planRevisions(plan))).toEqual(["machine/alta-os", "machine/briefing"]);
    await expect(systemDemo().bind!("mind", "gemini", planRevisions(plan))).rejects.toMatchObject({ status: 403, reason: "Demo" });
  });
});
