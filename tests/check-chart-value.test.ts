// The check `chart { id, value }` (server/checks/chart.mjs): the release holds an answer to that value. An optional
// value (`required: false`) left empty by its step is an answer too: the owner saw it and left it out, and the
// install goes on. A required one left empty is not. A temporary home only.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { sandboxEnv } from "./helpers/server";

const home = mkdtempSync(join(tmpdir(), "world-chart-value-"));
Object.assign(process.env, sandboxEnv(home));
const { runCheck } = await import("../server/checks/index.mjs" as any);

const folder = join(home, "chart");
mkdirSync(folder, { recursive: true });
writeFileSync(join(folder, "chart.json"), JSON.stringify({ id: "demo", version: "0.1.0", values: {
  phone: { kind: "text", label: { en: "Phone" }, default: "", required: false },
  name: { kind: "text", label: { en: "Name" } },
} }));
const release = (values: Record<string, unknown>) => {
  const d = join(home, ".local/state/alta/charts/demo");
  mkdirSync(d, { recursive: true });
  writeFileSync(join(d, "release.json"), JSON.stringify({ chart: "demo", version: "0.1.0", revision: 1, values, folder }));
};
const status = async (value: string) => (await runCheck({ type: "chart", id: "demo", value }, { home })).status;

it("an optional value left empty is answered; one not seen yet is not", async () => {
  release({});
  expect(await status("phone")).toBe("fail");
  release({ phone: "" });
  expect(await status("phone")).toBe("pass");
  release({ phone: "pixel-7" });
  expect(await status("phone")).toBe("pass");
});

it("a required value left empty is not answered", async () => {
  release({ name: "" });
  expect(await status("name")).toBe("fail");
  release({ name: "Nova" });
  expect(await status("name")).toBe("pass");
});
