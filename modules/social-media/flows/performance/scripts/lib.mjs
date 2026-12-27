// What the scripts of this flow share: the step's input, files, the networks and their apps, the posts made, the
// online services read.
// A flow is copied alone onto the machine, so each flow of the chart social-media carries its own copy of what it uses.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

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

/**
 * The networks a post goes to, each with the list of the flow that posts on it (one step per list, its apps fixed in
 * the flow) and the Android packages of its app. Facebook is never a list of its own: a post goes to the Facebook page
 * linked to an Instagram account, shared from Instagram in the same step.
 */
export const NETWORKS = {
  tiktok: { list: "tiktok", name: "TikTok", packages: ["com.zhiliaoapp.musically", "com.ss.android.ugc.trill"] },
  instagram: { list: "instagram", name: "Instagram", packages: ["com.instagram.android"] },
  youtube: { list: "youtube", name: "YouTube Shorts", packages: ["com.google.android.youtube"] },
  "linkedin-profile": { list: "linkedin", name: "LinkedIn", packages: ["com.linkedin.android"] },
  "linkedin-page": { list: "linkedin", name: "LinkedIn page", packages: ["com.linkedin.android"] },
};
export const LISTS = ["tiktok", "instagram", "youtube", "linkedin"];

export const PHONE = /^[A-Za-z0-9][A-Za-z0-9 ._:-]{0,63}$/;
export const HANDLE = /^@?[\p{L}\p{N}._ -]{1,60}$/u;

/** An account's key: the network and the handle, lower case, without @ (the same account whatever the case). */
export const accountKey = (network, handle) => `${network}:${String(handle ?? "").trim().replace(/^@/, "").toLowerCase()}`;

/**
 * An item id of a list (alta-flow §4): from the network and the handle, only the letters and digits that fit. When
 * something of the handle does not fit (a dot, an underscore, a long name), it ends with a mark of the whole handle, so
 * that two accounts never get the same id.
 */
export function itemId(network, handle) {
  const words = `${network}-${String(handle ?? "").replace(/^@/, "")}`.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const id = /^[a-z]/.test(words) ? words : `a-${words}`;
  const key = accountKey(network, handle);
  if (id.length <= 32 && id === key.replace(":", "-")) return id;
  return `${id.slice(0, 25).replace(/-+$/, "")}-${createHash("sha256").update(key).digest("hex").slice(0, 6)}`;
}

/** The local day of a date, YYYY-MM-DD (the machine's time zone: the owner's day). */
export function localDay(d) {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
}

/**
 * The posts the flow `post` of this chart made, is making or will make on this machine, in this space: one row per account of
 * each run, read from the runs' own folders (the lists the step `schedule` wrote, the state of the steps that publish
 * and find the link). Never an agent's word: what a run's steps did.
 *
 *   { run, network, handle, key, phone, package, state, at, link?, video? }
 *   state: "waiting" (planned, or its next try is to come), "running" (its publishing step is going), "done"
 *          (published), "failed"
 */
export function postsOnMachine(runDir, { space, chart = "social-media", flow = "post" } = {}) {
  const root = dirname(runDir);
  const out = [];
  let ids = [];
  try { ids = readdirSync(root); } catch { return out; }
  for (const id of ids) {
    const dir = join(root, id);
    const run = tryJson(join(dir, "run.json"));
    if (!run || run.flow?.id !== flow || (run.space ?? null) !== (space ?? null)) continue;
    const f = tryJson(join(dir, "flow", "flow.json"));
    if (f?.chart !== chart) continue;
    const videoDir = join(dir, "inputs", "video");
    let video;
    try { const v = readdirSync(videoDir).filter(n => !n.startsWith("."))[0]; if (v) video = join(videoDir, v); } catch {}
    for (const list of LISTS) {
      const items = tryJson(join(dir, "work", list, "items.json"))?.items;
      if (!Array.isArray(items)) continue;
      for (const it of items) {
        const pub = run.steps?.[`publish-${list}@${it.id}`];
        // One not begun yet counts while its run goes on; one that began may have posted, whatever became of its run.
        const begun = pub?.state !== "skipped" && (pub?.startedAt || pub?.tries);
        if (!begun && (pub?.state === "skipped" || !["running", "asking"].includes(run.state))) continue;
        const link = tryJson(join(dir, "work", `link-${list}@${it.id}`, "post.json"))?.link;
        out.push({
          run: run.id, network: it.network, handle: it.handle, key: accountKey(it.network, it.handle), phone: it.phone, package: it.package,
          state: pub?.state ?? "waiting", at: pub?.endedAt ?? pub?.startedAt ?? tryJson(join(dir, "work", "plan", "plan.json"))?.at ?? run.startedAt, ...(typeof link === "string" ? { link } : {}), ...(video ? { video } : {}),
        });
      }
    }
  }
  return out;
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
