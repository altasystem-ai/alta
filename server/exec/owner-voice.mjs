// Executors owner-voice.learn {} and owner-voice.forget {}: the voice of the owner, known on this machine only (module
// owner-voice, its command `owner-voice`). Capability `ask`, a plan card, macOS, never hosted.
//   learn    the plan card holds a recorder (server/routes/capture.mjs) and a text to read; `owner-voice learn <recording>`
//            adds the take to the voiceprint, or says why it did not. The engine deletes the recording when the run ends.
//   forget   `owner-voice forget` erases the voiceprint. Erased and not archived: a copy kept would not be forgetting.
// The result of a take is `pass` (kept) and, once, `{ seconds, why? }`; `why` is short, noise or voices.

import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { childEnv } from "../lib/bins.mjs";
import { HOME } from "../lib/paths.mjs";
import { MAX_BYTES, MAX_SECONDS } from "../lib/audio.mjs";
import { readSave } from "../save.mjs";
import { programPath } from "./terminal.mjs";

export const argv = { status: ["status"], learn: file => ["learn", file], forget: ["forget"] };
export const WHY = ["short", "noise", "voices"];
const t = (en, fr) => ({ en, fr });

/** What to read aloud: about 25 seconds each, everyday words, another one at each take. */
export const TEXTS = [
  t("This morning the street was still quiet when the baker opened. Two neighbours were talking about the weather, a bicycle went by, and the smell of warm bread reached the corner. I bought a loaf, some butter and a jar of honey, then I walked home along the river, thinking about everything that was left to do before the evening.",
    "Ce matin, la rue était encore calme quand la boulangerie a ouvert. Deux voisins parlaient du temps, un vélo est passé, et l'odeur du pain chaud arrivait jusqu'au coin. J'ai pris une baguette, du beurre et un pot de miel, puis je suis rentré par le bord de la rivière, en pensant à tout ce qu'il restait à faire avant le soir."),
  t("When I plan a trip, I start with the map, never with the hotel. I look for the small roads, the villages with a market, the places where a train still stops twice a day. Then I count the hours, I take away half of what I wanted to see, and what is left is usually just right. Do we leave on Thursday or on Friday?",
    "Quand je prépare un voyage, je commence par la carte, jamais par l'hôtel. Je cherche les petites routes, les villages avec un marché, les gares où un train s'arrête encore deux fois par jour. Ensuite je compte les heures, j'enlève la moitié de ce que je voulais voir, et ce qui reste est en général parfait. On part jeudi ou vendredi ?"),
  t("The recipe is simple, but the order matters. First the onions, slowly, until they turn golden. Then the carrots, a little salt, and a glass of water. Leave it on a low heat for forty minutes and do not touch it. At the end, add lemon, black pepper and fresh herbs, taste it, and ask someone else what is missing.",
    "La recette est simple, mais l'ordre compte. D'abord les oignons, doucement, jusqu'à ce qu'ils soient dorés. Ensuite les carottes, un peu de sel et un verre d'eau. Laisser quarante minutes à feu doux, sans y toucher. À la fin, ajouter du citron, du poivre noir et des herbes fraîches, goûter, et demander à quelqu'un d'autre ce qu'il manque."),
];

/**
 * @param {string[]} args
 * @param {{ timeout?: number, signal?: AbortSignal }} [opts]
 * @returns {Promise<any>}
 */
const exec = (args, { timeout = 60000, signal } = {}) => new Promise(resolve => {
  const bin = programPath("owner-voice");
  if (!bin) return resolve({ ok: false, error: "the module owner-voice is not installed" });
  execFile(bin, args, { timeout, signal, maxBuffer: 1024 * 1024, env: childEnv({ NO_COLOR: "1" }) }, (e, stdout) => {
    try { resolve(JSON.parse(String(stdout).trim().split("\n").pop())); } catch { resolve({ ok: false, error: e ? "the program that knows the voice failed" : "the program that knows the voice did not answer" }); }
  });
});

/** Whether the module is there and what it keeps of the voice: counts only, read from the file beside the voiceprint. */
export function ownerVoiceState() {
  const installed = !!programPath("owner-voice");
  try { return { installed, kept: JSON.parse(readFileSync(join(HOME, ".local/share/alta/owner-voice/state.json"), "utf8")) }; } catch { return { installed }; }
}

const none = id => a => (Object.keys(a ?? {}).length ? [`${id} takes no argument`] : []);

const learn = {
  id: "owner-voice.learn",
  validate: none("owner-voice.learn"),
  needsCapture: () => true,
  async probe() {
    if (!programPath("owner-voice")) return { installed: false };
    const lang = /** @type {{ lang?: string }} */ (await readSave().catch(() => ({}))).lang === "fr" ? "fr" : "en";
    const s = await exec(argv.status, { timeout: 20000 });
    return { installed: true, lang, takes: Number.isInteger(s.takes) ? s.takes : 0 };
  },
  plan(a, probe) {
    const text = TEXTS[(probe?.takes ?? 0) % TEXTS.length];
    return {
      summary: "Learn the owner's voice from a recording",
      title: t("Record the voice", "Enregistrer la voix"),
      body: t(
        `The text below is read aloud, in the usual voice, for up to ${MAX_SECONDS} seconds. This machine computes a voiceprint from it, to tell in the recordings who is speaking. The recording is deleted right after; the voiceprint stays on this machine and can be erased at any time.`,
        `Le texte ci-dessous se lit à voix haute, avec la voix de tous les jours, pendant ${MAX_SECONDS} secondes au plus. Cette machine en calcule une empreinte, pour savoir qui parle dans les enregistrements. L'enregistrement est effacé juste après ; l'empreinte reste sur cette machine et peut être effacée à tout moment.`),
      command: "owner-voice learn <recording>",
      writes: ["~/.local/share/alta/owner-voice/"],
      capture: { kind: "audio", required: true, maxSeconds: MAX_SECONDS, maxBytes: MAX_BYTES },
      read: text[probe?.lang === "fr" ? "fr" : "en"],
      undo: { how: "command", command: "owner-voice forget", text: t("Erasing the voiceprint forgets every take.", "Effacer l'empreinte fait oublier toutes les prises.") },
    };
  },
  async run(a, { signal, log, capture }) {
    if (!capture?.file) return { ok: false, error: "nothing was recorded" };
    log("computing the voiceprint on this machine");
    const r = await exec(argv.learn(capture.file), { signal });
    if (signal?.aborted) return { ok: false, error: "cancelled" };
    if (!r.ok) return { ok: false, error: r.error ?? "the voice could not be learnt" };
    const why = WHY.includes(r.why) ? r.why : undefined;
    log(r.kept ? "the take was kept" : `the take was not kept (${why ?? "no reason given"})`);
    return { ok: true, pass: r.kept === true, once: { seconds: Number(r.seconds) || 0, ...(r.kept ? {} : { why: why ?? "noise" }) } };
  },
};

const forget = {
  id: "owner-voice.forget",
  validate: none("owner-voice.forget"),
  probe: () => ({ installed: !!programPath("owner-voice") }),
  plan: () => ({
    summary: "Erase the owner's voiceprint",
    title: t("Erase the voiceprint", "Effacer l'empreinte de la voix"),
    body: t("The voiceprint is erased from this machine, with no copy kept. The next recordings are no longer recognised until the voice is recorded again. What the memory already says stays as it is.",
      "L'empreinte est effacée de cette machine, sans copie. Les prochains enregistrements ne sont plus reconnus tant que la voix n'est pas enregistrée à nouveau. Ce que la mémoire dit déjà reste tel quel."),
    command: "owner-voice forget",
    writes: ["~/.local/share/alta/owner-voice/"],
    reversible: false,
  }),
  async run(a, { log }) {
    const r = await exec(argv.forget);
    if (!r.ok) return { ok: false, error: r.error ?? "the voiceprint could not be erased" };
    log("the voiceprint is erased");
    return { ok: true };
  },
};

export default { ids: ["owner-voice.learn", "owner-voice.forget"], byId: { "owner-voice.learn": learn, "owner-voice.forget": forget } };
