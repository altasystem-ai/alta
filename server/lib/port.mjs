// The kept port of this machine's Alta server (`--port kept`: the Mac app, play.sh). The address the runtime holds for
// Alta's own MCP server of each instance (`http://127.0.0.1:<port>/mcp`, server/alta-mcp/connect.mjs) names this port,
// so it must not change from one launch to the next: chosen once, at the first launch (PREFERRED when it is free, else
// a free one the system picks), kept in a file of this user only, and reused at every launch. When the kept port is
// taken, the server does not start on another one: it stops with words that say so (another port would leave every
// agent's address of Alta's tools dead, silently).
//
//   ~/.local/share/alta/port.json     { "schema": "alta.port/0.1", "port": <1024..65535> }, mode 600, folder 700
//
// A demo server reads the file and never writes it. `--port <n>` (tests, a developer) never reads or writes it.

import { chmodSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

export const PORT_SCHEMA = "alta.port/0.1";
/** The port tried first at the first launch: the server's default (and the CLI's when no server says where it is). */
export const PREFERRED = 8790;
export const portFile = home => join(home, ".local/share/alta/port.json");
const valid = p => Number.isInteger(p) && p >= 1024 && p <= 65535;

/** The kept port, or null (no file, another schema, a port out of range). */
export function readKeptPort(home) {
  try {
    const j = JSON.parse(readFileSync(portFile(home), "utf8"));
    return j && j.schema === PORT_SCHEMA && valid(j.port) ? j.port : null;
  } catch { return null; }
}

/** Keeps a port (written whole, then renamed; mode 600). */
export function keepPort(home, port) {
  if (!valid(port)) throw new Error(`not a port to keep: ${port}`);
  const f = portFile(home);
  mkdirSync(dirname(f), { recursive: true, mode: 0o700 });
  const tmp = `${f}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify({ schema: PORT_SCHEMA, port }) + "\n", { mode: 0o600 });
  chmodSync(tmp, 0o600);
  renameSync(tmp, f);
}

/**
 * The ports `--port kept` tries, in order: the kept one only (`kept: true`), or at the first launch PREFERRED then 0
 * (the system picks a free one), the one it gets to be kept.
 */
export function portChoice(home) {
  const kept = readKeptPort(home);
  return kept !== null ? { kept: true, tries: [kept] } : { kept: false, tries: [PREFERRED, 0] };
}

/** The words of a kept port that is taken, in English and French. */
export const takenWords = port => ({
  en: `The port ${port} of this machine's Alta server is taken by another program (or by another Alta server already running). The agents reach Alta's tools at this port: close that program, then start again.`,
  fr: `Le port ${port} du serveur Alta de cette machine est pris par un autre programme (ou par un autre serveur Alta déjà lancé). Les agents atteignent les outils d'Alta à ce port : fermer ce programme, puis relancer.`,
});

const listenOn = (server, port, bind) => new Promise((resolve, reject) => {
  const fail = e => { server.off("listening", ok); reject(e); };
  const ok = () => { server.off("error", fail); resolve(server.address().port); };
  server.once("error", fail);
  server.once("listening", ok);
  server.listen(port, bind);
});

/**
 * Listens on the kept port (`--port kept`). Resolves with the port; the first launch keeps the one it got (unless
 * `write` is false: a demo). Rejects with an Error whose `words` say what to do when the kept port is taken.
 */
export async function listenKept(server, bind, home, { write = true } = {}) {
  const { kept, tries } = portChoice(home);
  for (const p of tries) {
    try {
      const port = await listenOn(server, p, bind);
      if (!kept && write) keepPort(home, port);
      return port;
    } catch (e) {
      if (e?.code !== "EADDRINUSE") throw e;
      if (kept) { const words = takenWords(p); throw Object.assign(new Error(words.en), { code: "EADDRINUSE", words, port: p }); }
    }
  }
  throw new Error("no port to listen on");
}
