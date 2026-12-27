// What the scripts of this flow share: the step's input, files, the online services read.
// A flow is copied alone onto the machine, so each flow of the chart social-media carries its own copy of what it uses.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** The step's input (alta.flow-step/0.1), read from standard input. */
export const step = () => JSON.parse(readFileSync(0, "utf8"));

export const readJson = file => JSON.parse(readFileSync(file, "utf8"));
export function writeJson(file, value) { writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`); }
export function folder(path) { mkdirSync(path, { recursive: true }); return path; }
export const tryJson = file => { try { return readJson(file); } catch { return null; } };

/** Words in the two languages; one text is the same in both (a name, what a program answered). 300 characters each. */
const both = (en, fr = en) => (typeof en === "object" ? both(en.en, en.fr) : { en: String(en).slice(0, 300), fr: String(fr).slice(0, 300) });

/** Ends the step with a failure, its reason on the last line, in English and in French. */
export function fail(en, fr) {
  process.stdout.write(`${JSON.stringify({ error: both(en, fr) })}\n`);
  process.exit(1);
}

/** Ends the step with a short note shown to people, in English and in French. */
export function done(en, fr) {
  process.stdout.write(`${JSON.stringify({ note: both(en, fr) })}\n`);
  process.exit(0);
}

/** A file of a folder a step wrote, by name, or undefined. */
export function fileIn(dir, name) {
  const p = dir ? join(dir, name) : "";
  return p && existsSync(p) ? p : undefined;
}

/** The secret of the step's service, from its environment; the step fails when it is missing. Never printed. */
export function secret(name) {
  const v = process.env[name];
  if (!v) fail(`The secret ${name} is not set: add it where the flows' secrets are kept.`, `Le secret ${name} manque : l'ajouter là où sont gardés les secrets des flows.`);
  return v;
}

/** A call that failed: `error` for the files of the run, `said` for the people, in the two languages. */
const refusal = (status, en, fr) => ({ ok: false, status, error: en, said: { en, fr } });

/** One call to an online service: JSON in, JSON out, 60 s at most. A secret never appears in what is printed. */
export async function call(url, { method = "GET", headers = {} } = {}) {
  const init = { method, headers: { accept: "application/json", ...headers }, signal: AbortSignal.timeout(60_000) };
  let res;
  try { res = await fetch(url, init); } catch (e) { return refusal(0, `no answer from ${new URL(url).host} (${e.name})`, `pas de réponse de ${new URL(url).host} (${e.name})`); }
  let data;
  try { data = await res.json(); } catch { data = undefined; }
  if (!res.ok) {
    const msg = data?.error?.message ?? data?.error?.error_user_msg ?? data?.message ?? res.statusText;
    const answer = `${res.status}: ${String(msg).slice(0, 200)}`;
    return { ...refusal(res.status, `${new URL(url).host} answered ${answer}`, `${new URL(url).host} a répondu ${answer}`), data };
  }
  return { ok: true, status: res.status, data };
}
