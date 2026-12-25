// Files put on a phone (RFC 0036 §7): adb on the machine, over the phone's USB or wireless debugging. The runtime's
// Android node cannot write a file, so the machine does it, with a constant argv each time:
//
//   adb -s <serial> push <file> /sdcard/Movies/Alta/<name>
//   adb -s <serial> shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Movies/Alta/<name>
//   adb -s <serial> shell rm -f /sdcard/Movies/Alta/<name>              (an undo)
//
// A phone is reached only once its owner linked it: the executor `phone.link` (capability `phone-files`, a plan card)
// keeps which adb serial is which phone of the runtime in a file of the machine, mode 600:
//
//   ~/.local/state/alta/phones/links.json   { format: "alta.phone-links/0.1", phones: { <node>: { serial, at } } }
//
// A serial may be an address of the local network (wireless debugging): it stays in that file, never in the machine's
// document, which says only `files: true` for a linked phone (alta-system-1 §3e).

import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { basename, dirname, join } from "node:path";
import { HOME } from "../lib/paths.mjs";
import { bin } from "../lib/bins.mjs";
import { core } from "../lib/core.mjs";
import { runProgram } from "../exec/proc.mjs";

const PH = await core("phones/phone.ts");
export { PH };

export const linksFile = (home = HOME) => join(home, ".local/state/alta/phones/links.json");

/** The links of the machine: `{ <node>: { serial, at } }` (empty when there is no file or it cannot be read). */
export function readLinks({ home = HOME } = {}) {
  try {
    const got = PH.linksOf(JSON.parse(readFileSync(linksFile(home), "utf8")));
    return got.problem ? {} : got.phones;
  } catch { return {}; }
}

/** Writes the links whole, atomically, mode 600. */
export function writeLinks(phones, { home = HOME } = {}) {
  const f = linksFile(home);
  mkdirSync(dirname(f), { recursive: true, mode: 0o700 });
  const tmp = `${f}.${randomBytes(3).toString("hex")}`;
  writeFileSync(tmp, JSON.stringify({ format: PH.ADB_LINKS_FORMAT, phones }, null, 2) + "\n", { mode: 0o600 });
  renameSync(tmp, f);
}

/** The serial of a linked phone, or null. */
export const serialOf = (node, o) => readLinks(o)[node]?.serial ?? null;

/** The three commands, each a constant argv of `adb`. */
export const pushArgv = (serial, file, name) => ["-s", serial, "push", file, `${PH.PHONE_FILES_DIR}/${name}`];
export const scanArgv = (serial, name) => ["-s", serial, "shell", "am", "broadcast", "-a", "android.intent.action.MEDIA_SCANNER_SCAN_FILE", "-d", `file://${PH.PHONE_FILES_DIR}/${name}`];
export const removeArgv = (serial, name) => ["-s", serial, "shell", "rm", "-f", `${PH.PHONE_FILES_DIR}/${name}`];
export const devicesArgv = () => ["devices"];

/**
 * The serials adb sees and their state (`device`, `offline`, `unauthorized`), or `{ error }` when adb does not run.
 * @param {{ signal?: AbortSignal }} [opts]
 */
export async function devices({ signal } = {}) {
  const r = await runProgram(bin("adb"), devicesArgv(), { signal, timeoutMs: 20_000 });
  if (r.code !== 0) return { error: r.code === -1 ? "adb is not installed" : (r.stderrTail.at(-1) ?? `adb ended with ${r.code}`) };
  const out = {};
  for (const line of String(r.stdout).split("\n").slice(1)) {
    const [serial, state] = line.trim().split(/\s+/);
    if (serial && state && PH.ADB_SERIAL.test(serial)) out[serial] = state;
  }
  return { devices: out };
}

/**
 * What a list of files would be on the phone: `{ files: [{ path, name, bytes }] }`, or `{ error }` (not a video or a
 * picture, too many, too large, not a file).
 */
export function phoneFiles(paths, run) {
  if (!paths.length) return { error: "no video or picture to put on the phone" };
  if (paths.length > PH.MAX_PHONE_FILES) return { error: `at most ${PH.MAX_PHONE_FILES} files go on a phone in one step` };
  const files = [];
  for (const p of paths) {
    let st;
    try { st = statSync(p); } catch { return { error: `${basename(p)} cannot be read` }; }
    if (!st.isFile()) return { error: `${basename(p)} is not a file` };
    if (st.size > PH.MAX_PHONE_FILE_BYTES) return { error: `${basename(p)} is larger than 4 GB` };
    // Two files may have one name there ("東京.mp4" and "大阪.mp4", or the same name in two folders; a gallery's folder
    // does not tell capitals apart): the second one is numbered, never put over the first.
    const taken = new Set(files.map(f => f.name.toLowerCase()));
    let name = PH.phoneFileName(run, basename(p));
    for (let n = 2; name && taken.has(name.toLowerCase()); n++) name = PH.phoneFileName(run, basename(p), n);
    if (!name) return { error: `${basename(p)} is not a video or a picture (${PH.PHONE_FILE_EXT.source})` };
    files.push({ path: p, name, bytes: st.size });
  }
  return { files };
}

/**
 * Puts files in the gallery of a linked phone: for each, `push` then the media scan, so the phone's apps see it.
 * Resolves `{ ok: true, names }` or `{ ok: false, error, names }` (the files already put); never throws.
 * @param {string} serial
 * @param {any[]} files
 * @param {{ signal?: AbortSignal, log?: (message: string, data?: any) => void }} [opts]
 */
export async function pushFiles(serial, files, { signal, log } = {}) {
  const names = [];
  if (!PH.ADB_SERIAL.test(String(serial ?? ""))) return { ok: false, error: "the phone's adb serial is malformed", names };
  const adb = bin("adb");
  for (const f of files) {
    if (!existsSync(f.path)) return { ok: false, error: `${f.name} is no longer there`, names };
    const push = await runProgram(adb, pushArgv(serial, f.path, f.name), { signal, timeoutMs: 15 * 60_000 });
    if (push.code !== 0) return { ok: false, error: push.code === -1 ? "adb is not installed" : `adb push: ${push.stderrTail.at(-1) ?? `ended with ${push.code}`}`, names };
    const scan = await runProgram(adb, scanArgv(serial, f.name), { signal, timeoutMs: 60_000 });
    if (scan.code !== 0) return { ok: false, error: `adb media scan: ${scan.stderrTail.at(-1) ?? `ended with ${scan.code}`}`, names };
    names.push(f.name);
    log?.(`${f.name} put on the phone`);
  }
  return { ok: true, names };
}

/**
 * Takes files a push put away again (an undo).
 * @param {string} serial
 * @param {string[]} names
 * @param {{ signal?: AbortSignal }} [opts]
 */
export async function removeFiles(serial, names, { signal } = {}) {
  for (const n of names) {
    const r = await runProgram(bin("adb"), removeArgv(serial, n), { signal, timeoutMs: 60_000 });
    if (r.code !== 0) return { ok: false, error: `adb rm: ${r.stderrTail.at(-1) ?? `ended with ${r.code}`}` };
  }
  return { ok: true };
}
