// disk { minFreeGb }: the disk of the owner's home folder has at least that many gigabytes free (RFC 0074). A disk that
// is full stops everything at once: a database refuses its writes, a settings file is cut in the middle. Read only: one
// call to the system, nothing listed, nothing measured.

import { statfsSync } from "node:fs";
import { HOME } from "../lib/paths.mjs";

const GB = 1e9;

export default async function disk(k, env, via = "") {
  let free;
  try { const s = statfsSync(env?.home ?? HOME); free = (s.bavail * s.bsize) / GB; } catch { return { status: "unverifiable", detail: `the disk cannot be read${via}` }; }
  const said = `${free < 10 ? free.toFixed(1) : Math.round(free)} GB free`;
  return free >= Number(k.minFreeGb) ? { status: "pass", detail: `${said}${via}` } : { status: "fail", detail: `${said}, under ${k.minFreeGb} GB${via}` };
}
