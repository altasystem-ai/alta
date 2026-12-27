// Why a script step failed, as people read it on a run: the end of its standard error, else the last line of its output,
// else the exit (server/flows/doers.mjs `doScript`, alta-flow-0.1 §5.2). Each script is run for real in a temporary folder.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, expect, it } from "vitest";
// @ts-expect-error a module of the server, plain JavaScript
import { doScript } from "../server/flows/doers.mjs";

const dir = mkdtempSync(join(tmpdir(), "alta-flow-reason-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
const reason = async (body: string) => {
  mkdirSync(join(dir, "scripts"), { recursive: true });
  writeFileSync(join(dir, "scripts/s.mjs"), body);
  return (await doScript({ flowDir: dir, step: { run: "scripts/s.mjs" }, input: { run: "r", step: "s", round: 1, dir }, timeoutMs: 20_000, parse: () => ({ ok: true }) })).error;
};

it("the standard error first, else what the script said last, else how it ended", async () => {
  expect(await reason(`console.log("looking\\nmacOS does not give access."); process.exit(1);`)).toBe("macOS does not give access.");
  expect(await reason(`console.log("looking"); console.error("no network"); process.exit(1);`)).toBe("no network");
  expect(await reason(`process.exit(3);`)).toEqual({ en: "scripts/s.mjs exited with 3", fr: "scripts/s.mjs s'est arrêté avec le code 3" });
  expect(await reason(`console.log("done");`)).toBeUndefined();
});
