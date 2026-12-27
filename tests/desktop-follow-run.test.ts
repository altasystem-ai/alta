// A run followed from a page (desktop/src/spaces/follow-run.ts): a read that fails is not the run's failure.
import { expect, test } from "vitest";
import { AltaError, type RunView } from "@altasystem/ui-core";
import { runEnded } from "../desktop/src/spaces/follow-run";

const run = (state: string) => ({ id: "r1", state }) as unknown as RunView;
const reads = (...list: (RunView | Error)[]) => ({ run: async () => { const x = list.shift()!; if (x instanceof Error) throw x; return x; } });

test("the server away for two reads, then the run done: done", async () => {
  expect((await runEnded(reads(new Error("network"), run("running"), new Error("network"), run("ok")), run("running"), 1)).state).toBe("ok");
});

test("a run the server no longer knows: failed, with why", async () => {
  const lost = Object.assign(Object.create(AltaError.prototype) as AltaError, { status: 404 });
  const r = await runEnded(reads(lost), run("running"), 1);
  expect(r.state).toBe("failed");
  expect((r.result as { message: { en: string } }).message.en).toContain("no longer follows");
});
