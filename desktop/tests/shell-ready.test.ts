// The shell waits for the message the server sends when it is ready (server/server.mjs, over IPC): read from the server
// itself, so that a rename shows here first.
import { expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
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

// The shell itself (main.cjs), with an `electron` and a server that do nothing: what its window does with an address
// the page opens, [address, whether the system opens it].
const PLAY = `
const Module = require("node:module"), E = require("node:events");
const opened = []; let handler, ask;
const wc = Object.assign(new E(), { getURL: () => 'http://127.0.0.1:4567/', setWindowOpenHandler: f => { handler = f; } });
class BrowserWindow extends E { constructor() { super(); this.webContents = wc; } loadURL() { return Promise.resolve(); } isVisible() { return false; } }
const app = Object.assign(new E(), { setName() {}, commandLine: { appendSwitch() {} }, isPackaged: false, getVersion: () => "0", requestSingleInstanceLock: () => true, whenReady: () => Promise.resolve(), getLocale: () => "en", quit() {}, exit() {} });
const ses = { setPermissionRequestHandler(f) { ask = f; }, setPermissionCheckHandler() {}, webRequest: { onBeforeRequest() {} } };
const electron = { app, BrowserWindow, Menu: { setApplicationMenu() {}, buildFromTemplate: x => x }, dialog: {}, nativeTheme: {}, powerMonitor: { on() {} }, screen: { getPrimaryDisplay: () => ({ workAreaSize: { width: 1600, height: 1000 } }) }, session: { fromPartition: () => ses }, shell: { openExternal: u => opened.push(u) } };
require("node:child_process").fork = () => { const s = Object.assign(new E(), { pid: 0, exitCode: null, stdout: new E(), stderr: new E() }); setTimeout(() => s.emit("message", { type: "server-ready", url: "http://127.0.0.1:4567/?t=x" }), 5); return s; };
const load = Module._load; Module._load = function (r, ...a) { return r === "electron" ? electron : load.call(this, r, ...a); };
const [main, ...urls] = process.argv.slice(1);
require(main);
const go = setInterval(() => {
  if (!handler) return;
  clearInterval(go);
  if (urls[0] === "permissions") {
    console.log(JSON.stringify(urls.slice(1).map(u => { const [permission, requestingUrl] = u.split(" "); let yes; ask(wc, permission, v => { yes = v; }, { requestingUrl, isMainFrame: true }); return yes; })));
    process.exit(0);
  }
  console.log(JSON.stringify(urls.map(url => { const n = opened.length, r = handler({ url }); return [url, opened.length > n, r.action]; })));
  process.exit(0);
}, 10);
`;
const play = (...args: string[]) => JSON.parse(execFileSync(process.execPath, ["-e", PLAY, join(__dirname, "..", "shell", "main.cjs"), ...args], {
  encoding: "utf8", timeout: 15_000, env: { PATH: process.env.PATH, ALTA_SANDBOX: "1", ALTA_SHELL_HIDDEN: "1", ALTA_USER_HOME: mkdtempSync(join(tmpdir(), "alta-shell-")) },
}));
it("a link of the page opens in the person's browser or mail program, never in a window of the app", () => {
  const open = ["https://example.org/", "mailto:a@example.org", "http://127.0.0.1:8288/runs", "tg://new/group"];
  const not = ["http://example.org/", "file:///etc/passwd", "blob:http://127.0.0.1:4567/0b1c", "tg://resolve?domain=x", "mailto:"];
  expect(play(...open, ...not)).toEqual([...open.map(u => [u, true, "deny"]), ...not.map(u => [u, false, "deny"])]);
});
it("a Copy button of the page may write the clipboard; reading it, and another origin, stay refused", () => {
  const own = "http://127.0.0.1:4567/", other = "https://example.org/";
  expect(play("permissions", `clipboard-sanitized-write ${own}`, `clipboard-sanitized-write ${other}`, `clipboard-read ${own}`, `geolocation ${own}`)).toEqual([true, false, false, false]);
});
