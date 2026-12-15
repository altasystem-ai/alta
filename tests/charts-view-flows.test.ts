// GET /api/charts: a row with views names each flow its sections list (alta-os-extension-0.1 §3, `viewFlows`): the title
// of its flow.json and the value that turns it on, so the page of an instance never shows a flow's bare id.
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchServer, sandboxEnv, type Running } from "./helpers/server";

const ROOT = join(import.meta.dirname, "..");

describe("the flows of a chart's views", () => {
  let srv: Running | undefined;
  beforeAll(async () => { srv = await launchServer([], { env: sandboxEnv(undefined, { ALTA_CHARTS: join(ROOT, "modules/marketing-machine") }) }); }, 30_000);
  afterAll(() => srv?.stop());

  it("gives each flow listed its title and the value that turns it on", async () => {
    const r = await fetch(srv!.base + "/api/charts", { headers: { "X-Alta-Token": "test-token", Origin: srv!.base } });
    const row = (await r.json()).charts.find((c: any) => c.id === "marketing-machine");
    expect(row.views?.length).toBeGreaterThan(0);
    expect(row.viewFlows["ai-visibility"]).toEqual({ title: { en: "Follow the brand in AI answers", fr: "Suivre la marque dans les réponses des IA" }, value: "ai-visibility" });
    expect(row.viewFlows["seo-audit"]).toMatchObject({ title: { en: "Audit the site for Google" }, value: "seo-audit" });
  });
});
