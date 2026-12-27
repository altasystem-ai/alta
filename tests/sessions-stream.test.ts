// The event stream of a session (server/routes/sessions.mjs): a reader who leaves lets go of the session, also one who
// left while the session was still being opened. Held for nobody, a session takes one of the server's places for good.
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { expect, it } from "vitest";
import { startStream } from "../server/routes/sessions.mjs";

/** Reads a stream whose session takes `opens` ms to open, and leaves after `leaves` ms: how many times it was let go of. */
async function readerWhoLeaves(opens: number, leaves: number) {
  let closed = 0, started = () => {};
  const began = new Promise<void>(r => { started = r; });
  const srv = createServer(async (req: IncomingMessage, res: ServerResponse) => {
    await new Promise(r => setTimeout(r, opens));
    startStream(req, res).onClose(() => { closed++; });
    started();
  });
  await new Promise<void>(r => srv.listen(0, "127.0.0.1", r));
  const ctl = new AbortController();
  const read = fetch(`http://127.0.0.1:${(srv.address() as AddressInfo).port}/`, { signal: ctl.signal }).catch(() => {});
  setTimeout(() => ctl.abort(), leaves);
  await began;
  const beforeLeaving = leaves > opens ? closed : null;
  await read;
  await new Promise(r => setTimeout(r, Math.max(0, leaves - opens) + 100));
  srv.closeAllConnections();
  await new Promise(r => srv.close(r));
  return { closed, beforeLeaving };
}

it("a reader who left while the session opened lets go of it", async () => {
  expect((await readerWhoLeaves(150, 50)).closed).toBe(1);
});

it("a reader who leaves later lets go of it then, once", async () => {
  expect(await readerWhoLeaves(20, 150)).toEqual({ closed: 1, beforeLeaving: 0 });
});
