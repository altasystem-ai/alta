// Executor phone.push { phone, file } (RFC 0036 §7, docs/standards/runs-routes-checks.md): puts one video or picture
// of the machine in the gallery of a phone the owner linked (phone.link). Capability `phone-files`
// (--allow-phone-files), always a plan card. A flow's step does the same with `phone.files` (alta-flow §4.1), under
// the owner's agreement of that run; this executor is the owner's own push, from a page or the command line.
//
//   adb -s <serial> push <file> /sdcard/Movies/Alta/<name>
//   adb -s <serial> shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE -d file:///sdcard/Movies/Alta/<name>
//
// The file: an absolute path in the owner's home, outside a hidden folder, a video or a picture, 4 GB at most. Undo:
// `adb -s <serial> shell rm -f /sdcard/Movies/Alta/<name>`.

import { realpathSync } from "node:fs";
import { isAbsolute, relative, sep } from "node:path";
import { HOME } from "../lib/paths.mjs";
import { PH, devices, phoneFiles, pushFiles, removeFiles, serialOf } from "../phones/adb.mjs";

const say = (en, fr) => ({ en, fr });
const MB = n => `${Math.max(1, Math.round(n / 1e6))} MB`;

/** The file, checked: in the home, not in a hidden folder. Returns its real path, or a problem. */
function fileOf(path) {
  let real;
  try { real = realpathSync(path); } catch { return { problem: "the file does not exist" }; }
  let home;
  try { home = realpathSync(HOME); } catch { home = HOME; }
  const rel = relative(home, real);
  if (!rel || rel.startsWith("..") || isAbsolute(rel)) return { problem: "the file is not in the home folder" };
  if (rel.split(sep).some(p => p.startsWith("."))) return { problem: "the file is in a hidden folder" };
  return { real };
}

/** What the run will do: the serial, the file as it goes on the phone; or why not. */
async function target(a) {
  const f = fileOf(a.file);
  if (f.problem) return { why: f.problem };
  const name = PH.phoneFileName(`push-${Date.now().toString(36)}`, a.file);
  if (!name) return { why: "the file is not a video or a picture" };
  const got = phoneFiles([f.real], "push");
  if (got.error) return { why: got.error };
  const serial = serialOf(a.phone);
  if (!serial) return { why: `the phone ${a.phone} is not linked to this machine (phone.link)` };
  const d = await devices();
  if (d.error) return { why: d.error };
  if (d.devices[serial] !== "device") return { why: `adb does not reach the phone ${a.phone} now` };
  return { serial, file: { ...got.files[0], name } };
}

export default {
  id: "phone.push",
  validate(a) {
    const p = Object.keys(a ?? {}).filter(k => k !== "phone" && k !== "file").map(k => `unknown argument ${k}`);
    if (typeof a?.phone !== "string" || !PH.PHONE_NODE.test(a.phone)) p.push("phone: the runtime's id or name of the phone");
    if (typeof a?.file !== "string" || !isAbsolute(a.file)) p.push("file: an absolute path");
    else if (!PH.PHONE_FILE_EXT.test(a.file)) p.push("file: a video or a picture (mp4, mov, m4v, webm, jpg, jpeg, png, webp)");
    return p;
  },
  probe: target,
  plan(a, pr) {
    const name = a.file.split("/").pop();
    return {
      summary: `Put ${name} in the gallery of the phone ${a.phone}`,
      title: say(`Put ${name} on the phone ${a.phone}`, `Mettre ${name} sur le téléphone ${a.phone}`),
      body: say(
        `The file is copied into the phone's gallery (${PH.PHONE_FILES_DIR}), where its apps can pick it. Nothing is posted: the file only sits on the phone.`,
        `Le fichier est copié dans la galerie du téléphone (${PH.PHONE_FILES_DIR}), où ses applications peuvent le choisir. Rien n'est publié : le fichier est seulement sur le téléphone.`),
      cta: say("Put it on the phone", "Le mettre sur le téléphone"),
      command: `adb -s <the phone's serial> push ${name} ${PH.PHONE_FILES_DIR}/`,
      ...(pr?.file ? { items: [{ name: say("File", "Fichier"), what: `${name}, ${MB(pr.file.bytes)}` }] } : {}),
      writes: [say(`a file in the gallery of the phone ${a.phone}`, `un fichier dans la galerie du téléphone ${a.phone}`)],
      ...(pr?.why ? { blocked: say(`Not possible: ${pr.why}.`, `Pas possible : ${pr.why}.`) } : {}),
    };
  },
  /** @param {any} a @param {import("./proc.mjs").RunCtx} [ctx] */
  async run(a, { signal, keep, log } = {}) {
    const t = await target(a);
    if (t.why) return { ok: false, error: t.why };
    const put = await pushFiles(t.serial, [t.file], { signal, log });
    if (put.names.length) keep?.({ serial: t.serial, names: put.names });
    return put.ok ? { ok: true, name: t.file.name } : { ok: false, error: put.error };
  },
  /** @param {any} _a @param {import("./proc.mjs").RunCtx} [ctx] */
  async undo(_a, { state, signal } = {}) {
    if (!state?.names?.length) return { ok: true };
    return removeFiles(state.serial, state.names, { signal });
  },
};
