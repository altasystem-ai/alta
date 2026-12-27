#!/usr/bin/env node
// The demo of the flows API (docs/standards/alta-flow-0.1.md §12): content/demo/flows.demo.json, what
// `node server/server.mjs --demo` serves under /api/flows and what the UI library's flowsDemo() reads. Built, never
// written by hand: the two example flows with their real files, and five runs of course-localization moved by the run's
// own rules (core/flows/run.ts) on a fake clock, so the data is always a run the engines could have left.
//
//   node scripts/flows-demo.mjs            writes content/demo/flows.demo.json
//   node scripts/flows-demo.mjs --check    exits 1 when the file is not what this script builds (tests/flows-api.test.ts)
//
// The five runs: one moving (a call to the avatar service failed once and is tried again, people asked for two
// languages), one failed after three rounds of the video check, one done, one cancelled, one waiting for people only.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { core } from "../server/lib/core.mjs";
import { listFiles, scriptDigests } from "../server/flows/store.mjs";
import { askingRows, fileView, flowSummary, newestFirst, runSummary } from "../server/flows/views.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const DEMO_FILE = join(ROOT, "content/demo/flows.demo.json");
const F = await core("flows/flow.ts");
const R = await core("flows/run.ts");
const ENGINES = ["server/flows/engine.json", "runners/inngest/engine.json"].map(f => JSON.parse(readFileSync(join(ROOT, f), "utf8")));

/** Where the runs would be on the demo's invented machine (never read: only written into the runs' paths). */
const STATE = "/Users/maya/.local/state/alta/flows";
const MIN = 60_000, H = 60 * MIN;
const iso = t => new Date(t).toISOString();

function readExample(id) {
  const dir = join(ROOT, "examples/flow", id);
  const files = listFiles(dir);
  return { id, dir, files, flow: JSON.parse(readFileSync(join(dir, "flow.json"), "utf8")) };
}

/**
 * Moves a run with the run's rules: every ready instance begins; `policy(key, stepRun, step)` says how long it takes and
 * its outcome (`{ ms, outcome }`), or null to leave it running or asking. Outcomes come in time order; a retry waits its
 * `retry.wait`. Nothing past `until` happens. Returns the run, the clock, and the files the steps wrote.
 */
function simulate(flow, run, { start, until = Infinity, policy, files }) {
  const stepOf = id => flow.steps.find(s => s.id === id);
  const pending = [];
  let now = start;
  for (;;) {
    for (const key of R.ready(flow, run)) {
      const r = run.steps[key];
      if (r.tries > 0) {
        const at = Date.parse(r.endedAt) + (R.retryAfter(flow, run, key) ?? 0);
        if (at > now) { if (!pending.some(p => p.key === key)) pending.push({ key, end: at, wake: true }); continue; }
      }
      run = R.begin(flow, run, key, iso(now));
      const d = policy(key, run.steps[key], stepOf(run.steps[key].step));
      if (d) pending.push({ key, end: now + d.ms, ...d });
    }
    pending.sort((a, b) => a.end - b.end || a.key.localeCompare(b.key));
    if (!pending.length || pending[0].end > until) break;
    const p = pending.shift();
    now = p.end;
    if (p.wake) continue;
    const before = run.steps[p.key];
    run = R.settle(flow, run, p.key, p.outcome, iso(now));
    if (p.outcome.ok) {
      const io = R.ioOf(flow, run, p.key);
      for (const [name, folder] of Object.entries(io.writes)) for (const [file, view] of Object.entries(p.writes?.(name) ?? defaultWrite(name, before)))
        files[`${folder}/${file}`] = view;
    }
  }
  return { run, now };
}

const text = (t) => ({ text: t });
const binary = size => ({ binary: true, size });
/** What a step writes in its folder when the policy says nothing: a short text file. */
function defaultWrite(name, r) {
  const item = r.item ? ` (${r.item})` : "";
  const what = {
    "draft-a": "Traduction fidèle", "draft-b": "Traduction native", "draft-c": "Traduction pour la voix", text: "Texte retenu",
    motion: "Gestes et effets relevés", "avatar-video": "Vidéo de l'avatar", "course-text": "Cours écrit traduit", "video-out": "Vidéo montée",
    delivery: "Paquet SCORM", transcript: "Transcription", profile: "Profil de langue", clips: "Extraits de films",
  }[name] ?? name;
  if (name === "video-out" || name === "avatar-video") return { "video.mp4": binary(48_200_000 + r.round * 1_000_000) };
  if (name === "delivery") return { "scorm.zip": binary(61_500_000) };
  if (name === "clips") return { "extrait-01.mp4": binary(12_400_000), "extrait-02.mp4": binary(9_800_000) };
  return { "text.md": text(`# ${what}${item}\n\nTour ${r.round}.\n`) };
}

/** A FileView for a file the demo invented (`text` or `binary`). */
const viewOf = (path, f) => f.binary ? { path, size: f.size, binary: true } : { path, size: Buffer.byteLength(f.text), text: f.text };

// ---- the five runs -----------------------------------------------------------------------------------------------

const ok = (ms, note) => ({ ms, outcome: { ok: true, ...(note ? { note } : {}) } });
const yes = ms => ({ ms, outcome: { ok: true, verdict: "yes" } });
const no = (ms, comment) => ({ ms, outcome: { ok: true, verdict: "no", comment } });
const fail = (ms, error) => ({ ms, outcome: { ok: false, error } });
const answered = (ms, note) => ({ ms, outcome: { ok: true, note } });

/** The time and the outcome of the common steps, for a run where nothing goes wrong. */
function usual(r, s) {
  const lang = r.item ?? "";
  switch (s.id) {
    case "profile": return answered(2 * H + 10 * MIN, { en: "text given", fr: "texte donné" });
    case "transcribe": return ok(18 * MIN, { en: "transcript of 14 min 32 s", fr: "transcription de 14 min 32 s" });
    case "translate-a": return ok(6 * MIN, { en: `translated into ${lang}, 1,240 words`, fr: `traduit en ${lang}, 1 240 mots` });
    case "translate-b": return ok(8 * MIN, { en: `translated into ${lang}, 1,228 words`, fr: `traduit en ${lang}, 1 228 mots` });
    case "translate-c": return ok(7 * MIN, { en: `translated into ${lang}, 1,251 words`, fr: `traduit en ${lang}, 1 251 mots` });
    case "pick": return ok(4 * MIN, r.round > 1 ? { en: "version B done again with the remark", fr: "version B reprise avec la remarque" } : { en: "version B kept, closer to the script", fr: "version B gardée, plus fidèle au script" });
    case "text-review": return yes(45 * MIN);
    case "motion": return ok(22 * MIN, { en: "12 gestures and 4 effects listed", fr: "12 gestes et 4 effets relevés" });
    case "avatar": return ok(14 * MIN, { en: "avatar generated, 14 min 30 s", fr: "avatar généré, 14 min 30 s" });
    case "excerpts": return answered(5 * H, { en: "files given", fr: "fichiers donnés" });
    case "course": return ok(9 * MIN, { en: "34 screens translated", fr: "34 écrans traduits" });
    case "edit": return ok(25 * MIN, r.round > 1 ? { en: "edit done again", fr: "montage repris" } : { en: "edit done, 14 min 41 s", fr: "montage terminé, 14 min 41 s" });
    case "check-language": return yes(6 * MIN);
    case "check-video": return yes(11 * MIN);
    case "client-review": return yes(26 * H);
    case "package": return ok(3 * MIN, { en: "SCORM 1.2 ready", fr: "SCORM 1.2 prêt" });
  }
  return ok(5 * MIN);
}

const VIDEO = "cours.mp4", SCORM = "cours-rise.zip", SCRIPT = "script.md", PROFILES = "profils.json";
const inputsOf = (id, { languages, script = true, profiles = true }) => {
  const at = name => `${STATE}/runs/${id}/inputs/${name}`;
  return { languages, ...(profiles ? { profiles: at(`profiles/${PROFILES}`) } : {}), ...(script ? { script: at(`script/${SCRIPT}`) } : {}), video: at(`video/${VIDEO}`), scorm: at(`scorm/${SCORM}`) };
};
const inputFiles = ({ script = true, profiles = true }) => ({
  [`inputs/video/${VIDEO}`]: binary(812_000_000),
  [`inputs/scorm/${SCORM}`]: binary(38_600_000),
  ...(script ? { [`inputs/script/${SCRIPT}`]: text("# Script\n\n00:00 Bonjour et bienvenue dans ce module.\n00:12 Nous allons voir les gestes essentiels.\n") } : {}),
  ...(profiles ? { [`inputs/profiles/${PROFILES}`]: text(`${JSON.stringify({ en: { avatar: "Anna", voice: "en-GB-calm", address: "you" }, de: { avatar: "Lena", voice: "de-DE-warm", address: "Sie" } }, null, 2)}\n`) } : {}),
});

const RUNS = [
  {
    // Moving: the avatar service failed once for English and is tried again; people are asked for the excerpts.
    id: "20261208-incend", title: "Cours incendie", start: Date.parse("2026-12-08T09:12:00Z"), until: Date.parse("2026-12-08T10:31:00Z"),
    opts: { languages: ["en", "de"] },
    policy: (key, r, s) => {
      if (s.id === "excerpts") return null;
      if (key === "text-review@de" && r.attempt === 1) return no(38 * MIN, "Le registre est trop familier : vouvoyer la personne qui suit le cours.");
      if (key === "avatar@en" && r.attempt === 1) return fail(3 * MIN, "HeyGen a répondu 503 (service indisponible)");
      if (key === "avatar@en") return ok(20 * H, "avatar généré");
      return usual(r, s);
    },
  },
  {
    // Failed: the video check said no three times; the run stops there.
    id: "20261205-gestes", title: "Gestes et postures", start: Date.parse("2026-12-05T08:30:00Z"),
    opts: { languages: ["nl-nl"], script: false, profiles: false },
    policy: (key, r, s) => {
      if (s.id === "check-video") return [
        no(12 * MIN, "Les sous-titres débordent du cadre à 02:14."),
        no(10 * MIN, "Coupure du son à 05:40 depuis le nouvel export."),
        no(9 * MIN, "Le logo de fin manque encore, et la coupure à 05:40 est revenue."),
      ][r.attempt - 1] ?? yes(9 * MIN);
      return usual(r, s);
    },
  },
  {
    // Done: a translation timed out once, the language check sent Spanish back once, the client approved both.
    id: "20261201-accueil", title: "Accueil des nouveaux arrivants", start: Date.parse("2026-12-01T13:05:00Z"),
    opts: { languages: ["en", "es"] },
    policy: (key, r, s) => {
      if (key === "translate-b@es" && r.attempt === 1) return fail(30 * MIN, "timed out after 1800 s");
      if (key === "check-language@es" && r.attempt === 1) return no(7 * MIN, "« onboarding » est resté en anglais : écrire « incorporación ».");
      return usual(r, s);
    },
  },
  {
    // Cancelled while the translations ran.
    id: "20261203-secinfo", title: "Sécurité informatique", start: Date.parse("2026-12-03T10:00:00Z"), until: Date.parse("2026-12-03T10:05:00Z"),
    opts: { languages: ["de"] }, cancelAt: Date.parse("2026-12-03T10:05:00Z"),
    policy: (key, r, s) => usual(r, s),
  },
  {
    // Waiting for people only: the client approves each language.
    id: "20261207-distance", title: "Management à distance", start: Date.parse("2026-12-07T08:00:00Z"),
    opts: { languages: ["en", "nl-be"] },
    policy: (key, r, s) => (s.id === "client-review" ? null : usual(r, s)),
  },
];

// ---- the flows of the demo's space ----------------------------------------------------------------------------------
//
// The flows of the example space (content/demo/system.demo.json: `bakery`, its member marketing-machine), two of them
// with one run that waits on a pick: what the demo's queue of decisions points to (content/demo/decisions.demo.json),
// so that a decision opened in the demo shows what it offers.

const SPACE = "bakery";
/** The flows of marketing-machine, in the order of its chart's `flows`. */
const SPACE_FLOWS = ["seo-audit", "blog-daily", "ai-visibility", "ads-review", "ads-create", "marketing-week"];
const P = await core("flows/pick.ts");
function readSpaceFlow(id) {
  const dir = join(ROOT, "modules/marketing-machine/flows", id);
  return { id: `${SPACE}--${id}`, dir, files: listFiles(dir), flow: JSON.parse(readFileSync(join(dir, "flow.json"), "utf8")) };
}
const items = list => ({ "items.json": text(`${JSON.stringify({ items: list.map(([id, title]) => ({ id, title, file: `${id}.md` })) }, null, 2)}\n`),
  ...Object.fromEntries(list.map(([id, title, body]) => [`${id}.md`, text(`# ${title}\n\n${body}\n`)])) });
const FIXES = [
  ["home-title", "/ · Title of the page · Position 9", "Now: Corner Bakery. Proposed: Corner Bakery: sourdough bread and pastries, delivered within 5 km."],
  ["brunch-description", "/brunch-box · Description · Position 14", "Now: none. Proposed: The Sunday brunch box for four: bread, pastries, jam. Ordered by Friday noon."],
  ["bread-title", "/bread · Title of the page · Position 12", "Now: Our bread. Proposed: Sourdough bread baked each morning."],
  ["delivery-heading", "/delivery · First heading · Position 18", "Now: Delivery. Proposed: Bread delivered within 5 km, Tuesday to Sunday."],
  ["contact-description", "/contact · Description · Position 21", "Now: none. Proposed: Opening hours, address and phone of the shop."],
  ["pastries-title", "/pastries · Title of the page · Position 16", "Now: Pastries. Proposed: Pastries of the day, made with butter from the region."],
];
const ADS = [["brunch-december", "Brunch box, December · 6 € a day · paused", "Audience: families within 5 km. Text: The Sunday brunch box, ordered by Friday noon. Created paused."]];
const SPACE_RUNS = [
  {
    // The monthly audit: the fixes are found, the owner picks which ones are written.
    id: "wk51-bakery-seo", flow: "seo-audit", title: "Week 51", start: Date.parse("2026-12-14T07:40:00Z"), inputs: {},
    policy: (key, r, s) => ({
      locate: ok(5 * MIN, { en: "the site's folder found", fr: "dossier du site trouvé" }), "read-google": ok(2 * MIN, { en: "Search Console read for sc-domain:bakery.example", fr: "Search Console lue pour sc-domain:bakery.example" }), "read-site": ok(12 * MIN, { en: "14 pages read", fr: "14 pages lues" }),
      audit: { ...ok(15 * MIN, { en: "6 fixes proposed", fr: "6 corrections proposées" }), writes: name => (name === "fixes" ? items(FIXES) : { "text.md": text("# SEO audit, week 51\n\n14 pages read, 6 fixes proposed.\n") }) },
    })[s.id] ?? null,
  },
  {
    // An ad drafted: it is created paused, and the owner says whether it goes online.
    id: "wk51-bakery-ads", flow: "ads-create", title: "Brunch box, December", start: Date.parse("2026-12-14T08:35:00Z"), inputs: {},
    policy: (key, r, s) => ({
      prepare: ok(15 * MIN, { en: "one ad specified", fr: "une publicité définie" }),
      create: { ...ok(10 * MIN, { en: "1 ad created, paused", fr: "1 publicité créée, en pause" }), writes: () => items(ADS) },
    })[s.id] ?? null,
  },
];

// ---- the document ------------------------------------------------------------------------------------------------

/** The demo document, `{ index, flows, files, runs, runFiles, digests }`. */
export function buildDemo() {
  const examples = ["course-localization", "translate-review"].map(readExample);
  const course = examples[0];
  const runs = [];
  const runFiles = {};
  for (const spec of RUNS) {
    const flow = course.flow;
    const files = Object.fromEntries(Object.entries(inputFiles(spec.opts)));
    let run = { ...R.startRun(flow, spec.id, inputsOf(spec.id, spec.opts), iso(spec.start), { title: spec.title }), engine: "local" };
    ({ run } = simulate(flow, run, { start: spec.start, until: spec.until, policy: spec.policy, files }));
    if (spec.cancelAt) run = R.cancel(run, iso(spec.cancelAt));
    runs.push(run);
    const paths = Object.keys(files).sort();
    for (const p of paths) runFiles[`${run.id}:${p}`] = viewOf(p, files[p]);
    run.__files = paths;
  }
  // The runs of the space's flows, and what each pick that waits offers (as GET /api/flows/runs/<run>/pick gives it).
  // Every flow the instance's chart adds (its parts flow.add), as the machine lists them once it is installed; two of
  // them have a run.
  const spaceFlows = SPACE_FLOWS.map(readSpaceFlow);
  const flowOfRun = new Map(runs.map(r => [r.id, course.flow]));
  const picks = {};
  for (const spec of SPACE_RUNS) {
    const flow = spaceFlows.find(f => f.flow.id === spec.flow).flow;
    const files = {};
    let run = { ...R.startRun(flow, spec.id, spec.inputs, iso(spec.start), { title: spec.title, space: SPACE }), engine: "local" };
    ({ run } = simulate(flow, run, { start: spec.start, policy: spec.policy, files }));
    runs.push(run);
    flowOfRun.set(run.id, flow);
    const paths = Object.keys(files).sort();
    for (const p of paths) runFiles[`${run.id}:${p}`] = viewOf(p, files[p]);
    run.__files = paths;
    for (const [key, r] of Object.entries(run.steps)) {
      const step = flow.steps.find(s => s.id === r.step);
      if (r.state !== "asking" || step.ask !== "pick") continue;
      const folder = `work/${step.items}`;
      const list = P.readItems(JSON.parse(files[`${folder}/${P.ITEMS_FILE}`].text));
      picks[`${run.id}:${key}`] = { key, folder, items: list, ...P.pickBounds(step, list.length), verdict: !!step.verdict };
    }
  }

  // Approved: course-localization (as if the owner had read it); translate-review not yet, so its files are to approve.
  const info = [...examples, ...spaceFlows].map(e => {
    const problems = F.checkFlow(e.flow, { files: e.files });
    const digests = scriptDigests(e.dir, e.flow);
    return { ...e, problems, digests, unapproved: e.id === "translate-review" ? Object.keys(digests) : [], ...(e.id !== e.flow.id ? { space: SPACE } : {}) };
  });
  const clean = ({ __files, ...run }) => run;
  const summaries = Object.fromEntries(info.map(e => [e.id, flowSummary({ flow: e.flow, problems: e.problems, unapproved: e.unapproved, key: e.id, space: e.space, runs: runs.filter(r => (r.space ? `${r.space}--${r.flow.id}` : r.flow.id) === e.id).map(clean) })]));

  return {
    $comment: "Built by scripts/flows-demo.mjs from examples/flow and core/flows/run.ts; do not edit by hand.",
    index: {
      flows: info.map(e => summaries[e.id]),
      engines: ENGINES.map(e => ({ id: e.id, title: e.title, available: e.id === "local" })),
      asking: askingRows(runs.map(run => ({ run: clean(run), flow: flowOfRun.get(run.id) })), { countOf: (run, key) => picks[`${run.id}:${key}`]?.items.length }),
      can: { write: false },
      demo: true,
    },
    flows: Object.fromEntries(info.map(e => [e.id, { flow: e.flow, files: e.files, problems: e.problems, warnings: F.flowWarnings(e.flow, { files: e.files }), unapproved: e.unapproved, summary: summaries[e.id] }])),
    files: Object.fromEntries(info.flatMap(e => e.files.map(f => [`${e.id}:${f}`, fileView(f, readFileSync(join(e.dir, f)))]))),
    runs: Object.fromEntries(newestFirst(runs).map(run => [run.id, { run: clean(run), flow: flowOfRun.get(run.id), summary: runSummary(clean(run)), files: run.__files }])),
    runFiles,
    picks,
    digests: Object.fromEntries(info.map(e => [e.id, e.digests])),
  };
}

export const demoText = () => `${JSON.stringify(buildDemo(), null, 2)}\n`;

const main = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (main) {
  const want = demoText();
  if (process.argv.includes("--check")) {
    let have = "";
    try { have = readFileSync(DEMO_FILE, "utf8"); } catch {}
    if (have !== want) { console.error("content/demo/flows.demo.json is not what scripts/flows-demo.mjs builds: run node scripts/flows-demo.mjs"); process.exit(1); }
    console.log("content/demo/flows.demo.json is up to date");
  } else {
    writeFileSync(DEMO_FILE, want);
    console.log(`wrote ${DEMO_FILE.replace(ROOT + "/", "")}`);
  }
}
