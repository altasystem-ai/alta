// The shell waits for the message the server sends when it is ready (server/server.mjs, over IPC): read from the server
// itself, so that a rename shows here first.
import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

it("the shell accepts the ready message the server sends", () => {
  const server = readFileSync(join(__dirname, "..", "..", "server", "server.mjs"), "utf8");
  const sent = /ipc\(\{ type: "([a-z-]+)", port/.exec(server)?.[1];
  expect(sent).toBeTruthy();
  const shell = readFileSync(join(__dirname, "..", "shell", "main.cjs"), "utf8");
  expect(shell).toContain(`m.type === '${sent}'`);
});
