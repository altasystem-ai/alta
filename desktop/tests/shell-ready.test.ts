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

it("the shell starts the server on the kept port, and shows the words the server sends when it cannot start", () => {
  const server = readFileSync(join(__dirname, "..", "..", "server", "server.mjs"), "utf8");
  const shell = readFileSync(join(__dirname, "..", "shell", "main.cjs"), "utf8");
  // the port this Mac keeps from launch to launch (server/lib/port.mjs): the agents hold Alta's tools at it
  expect(shell).toContain("['--port', 'kept'");
  expect(shell).not.toContain("'--port', '0'");
  const sent = /send\(\{ type: "([a-z-]+)", text: words \}/.exec(server)?.[1];
  expect(sent).toBe("server-error");
  expect(shell).toContain(`m.type === '${sent}'`);
  expect(shell).toContain("failed(serverWords ||");
});
