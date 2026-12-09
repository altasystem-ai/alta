// Skeletons of Alta World's content, in memory: `scaffold(genre, { id })` returns the files of a new quest pack,
// guide, set of scenes, universe pack, mission, sign-in quest, or a content chart that carries quests or a universe
// pack in its `alta.world` extension. Each skeleton is valid as written against the game of this repository (tested:
// `alta world new` then `alta lint` is green for every genre), and says in its texts what to change. A chart of
// another kind is the protocol's: `alta chart new` (../chart-scaffold.ts).

import { ENTITY_KINDS, AGENT_ROLES } from "../../../../core/worldmodel/types";
import type { UniversePack } from "../../../../core/universe/pack";
import { splitPack } from "./packfolder";
import { signinPack } from "./signin";
import { SIGNIN_FLOWS, type SigninFlow } from "../../../../core/runs/signin";
import { chartHead, chartReadme, ID_RE, type ScaffoldFile } from "../chart-scaffold";

export type Genre = "quest-pack" | "onboarding" | "cinematics" | "universe" | "mission" | "signin" | "content-chart";
export const GENRES: readonly Genre[] = ["quest-pack", "onboarding", "cinematics", "universe", "mission", "signin", "content-chart"];
/** Other names accepted on the command line. */
export const GENRE_ALIASES: Readonly<Record<string, Genre>> = { quest: "quest-pack", quests: "quest-pack", pack: "quest-pack", guide: "onboarding", login: "signin", "sign-in": "signin", cinematic: "cinematics", scenes: "cinematics" };
/** Genres `alta world new` does not make: each answer says what to run instead. */
export const RESERVED_GENRES: Readonly<Record<string, string>> = {
  chart: "a chart is made by `alta chart new <dir> --kind <kind>`; a content chart that carries quests or a universe is `alta world new content-chart <dir>`",
  module: "a module is an Agent Chart: `alta chart new <dir> --kind module`",
  agent: "an agent is an Agent Chart: `alta chart new <dir> --kind agent`",
};
/** What a content chart carries in its `alta.world` extension. */
export const CARRIES = ["quests", "universe"] as const;
export type Carry = (typeof CARRIES)[number];

export interface ScaffoldOptions {
  /** Lower-case id of the new content (`^[a-z][a-z0-9-]{1,31}$`). */
  id: string;
  /** The branch a quest pack or mission joins (default "core"). */
  branch?: string;
  /** signin: the template, one flow of the standard (default "link-code"). */
  template?: string;
  /** signin: the tool (default: the template's own). */
  tool?: string;
  /** content-chart: what its `alta.world` extension carries (default "quests"). */
  carry?: string;
}
export { ID_RE, type ScaffoldFile };
const L = (en: string, fr: string) => ({ en, fr });
const json = (v: unknown) => JSON.stringify(v, null, 2) + "\n";
const title = (id: string) => id.split("-").map(w => w[0].toUpperCase() + w.slice(1)).join(" ");

export function resolveGenre(name: string): Genre | undefined {
  return (GENRES as readonly string[]).includes(name) ? (name as Genre) : GENRE_ALIASES[name];
}

function questPack(id: string, branch: string) {
  const uid = (q: string) => `${branch}.${id}.${q}`;
  return {
    schema: "alta.quests/0.3", branch,
    quests: [
      {
        id: `${id}-welcome`, uid: uid("welcome"), act: 1, giver: "daemon", main: false,
        title: L(`${title(id)}: first steps`, `${title(id)} : premiers pas`),
        summary: L("Replace this text: what the player learns here.", "Remplace ce texte : ce que le joueur apprend ici."),
        reward: { xp: 40 },
        steps: [
          // A manual step says why only the player can do it (`human`): here, reading is their own judgement.
          { id: "read", kind: "manual", human: "judge", title: L("Read what this pack is about", "Lire de quoi parle ce pack") },
          { id: "pick", kind: "choice", title: L("Pick a pace", "Choisir un rythme"), saves: `${id}.pace`,
            choices: [{ id: "calm", label: L("Calm", "Calme") }, { id: "busy", label: L("Busy", "Soutenu") }] },
          // "Do it": the step asks for a value (`inputs`), hands it to an executor of the closed list (`run.args`
          // refers to the input), shows the plan card, and is proven by a read-only check, never by the run itself.
          { id: "name", kind: "action", optional: true, title: L("Give your helper a name", "Donne un nom à ton assistant"),
            inputs: [{ id: "name", kind: "text", max: 40, label: L("Its name", "Son nom"), saves: `answers.${id}.name` }],
            run: { do: "agent.render-main", args: { name: { input: "name" } } },
            check: { type: "identity" } },
        ],
      },
      {
        // A repeatable quest: turned in as often as wanted, after its cooldown. (A daily one also needs
        // `reset`, and the dailies of a branch give at most 60 xp a day together: the core branch is full.)
        id: `${id}-round`, uid: uid("round"), act: 1, giver: "operator", type: "repeatable", repeat: { cooldownS: 3600 },
        requires: [uid("welcome")],
        title: L("A round", "Une ronde"), summary: L("Proven by the machine: at least one automation runs.", "Prouvée par la machine : au moins une automatisation tourne."),
        reward: { xp: 20 },
        steps: [{ id: "look", kind: "check", title: L("One automation runs", "Une automatisation tourne"), check: { type: "world", kind: "automation", state: ["running"], min: 1 } }],
      },
      {
        id: `${id}-instant`, uid: uid("instant"), act: 1, giver: "daemon", type: "instant",
        title: L("A quick one", "Une rapide"), reward: { xp: 15 },
        steps: [{ id: "done", kind: "manual", human: "judge", title: L("Say it is done", "Dire que c'est fait") }],
      },
    ],
  };
}

function mission(id: string, branch: string) {
  return {
    schema: "alta.quests/0.3", branch,
    quests: [{
      id: `${id}-mission`, uid: `${branch}.${id}.mission`, act: 1, giver: "architect",
      title: L(`${title(id)}: send an agent`, `${title(id)} : envoyer un agent`),
      summary: L("An agent goes out with written instructions and comes back with its answer.", "Un agent part avec des consignes écrites et revient avec sa réponse."),
      reward: { xp: 30 },
      steps: [
        { id: "brief", kind: "manual", human: "judge", title: L("Read the brief", "Lire les consignes") },
        { id: "send", kind: "mission", title: L("Send the architect", "Envoyer l'architecte"),
          mission: { agent: "architect", editable: true, brief: L("List three things I could automate this week, in one line each.", "Liste trois choses que je pourrais automatiser cette semaine, une ligne chacune.") } },
      ],
    }],
  };
}

function onboarding() {
  return {
    schema: "alta.onboarding/0.2", narrator: "daemon",
    beats: [
      { id: "hello", kind: "say", say: [L("Hello. Replace these lines with your guide's voice.", "Bonjour. Remplace ces lignes par la voix de ton guide."), L("Each beat is one moment of the tutorial.", "Chaque temps est un moment du tutoriel.")] },
      { id: "get", kind: "quest", quest: "core.get", auto: "app-open", say: L("You brought it home: the proof is that you read me.", "Tu l'as ramené chez toi : la preuve, tu me lis."), done: L("Done.", "Fait.") },
      // The hosted door: `auto: "hosted"` plays this beat only in a hosted world, as `app-open` plays `get` only on a Mac.
      { id: "arrive", kind: "quest", quest: "core.arrive", auto: "hosted", say: L("This world just lit up for you.", "Ce monde vient de s'allumer pour toi."), done: L("Done.", "Fait.") },
      { id: "end", kind: "say", say: L("Now, on your own.", "À toi de jouer."), track: "core.wake" },
    ],
  };
}

function cinematics() {
  return {
    schema: "alta.cinematics/0.1", trailer: "trailer",
    quests: { "core.get": { outro: "arrived" } }, types: { daily: "round" },
    scenes: {
      trailer: { title: L("A world wakes", "Un monde s'éveille"), recap: [L("Replace this recap: what the trailer says, read when skipped.", "Remplace ce résumé : ce que dit la bande-annonce, lu si on la passe.")],
        shots: [
          { kind: "fx", dur: 1, name: "letterbox" },
          { kind: "card", dur: 3, title: L("Once, a machine", "Il était une machine") },
          { kind: "pan", dur: 4, to: "centre", zoom: 1.2 },
          { kind: "line", dur: 4, who: "guardian", text: L("I keep watch.", "Je veille.") },
        ] },
      arrived: { title: L("Arrived", "Arrivé"), recap: [L("It runs on your machine now.", "Il tourne sur ta machine maintenant.")] },
      round: { title: L("Round done", "Ronde faite"), recap: [L("Back tomorrow.", "À demain.")] },
    },
  };
}

const PALETTE = { bg: "#0b1020", bg2: "#141a33", ink: "#e8ecff", muted: "#8a93b8", accent: "#7aa2ff", ok: "#5fd38a", warn: "#f2c14e", bad: "#ef6b6b", mock: "#6b7280", panel: "#10162c", panelInk: "#dfe5ff", line: "#2a3360" };

function universe(id: string) {
  const name = title(id).replace(/ /g, "");
  const glyph = (shape: string, fill = "accent") => ({ shape, size: 28, fill, glow: 0.4 });
  const kindLabels: Record<string, [string, string]> = {
    core: ["Heart", "the one you talk to"], agent: ["Keeper", "one of the four around the heart"], module: ["Tower", "a capability"],
    proposed: ["Sketch", "a capability not validated yet"], automation: ["Lantern", "a job that runs by itself"], "automation-orphan": ["Stray lantern", "a job nobody owns"],
    device: ["Stone", "a device linked to the system"], account: ["Gate", "an online account"], interface: ["Bell", "a way to talk to the system"],
    market: ["Fair", "the shared library and shop"], peer: ["Neighbour", "another owner's system"],
  };
  const roleLabels: Record<string, [string, string]> = { daemon: ["Heart", "spark"], architect: ["Builder", "owl"], operator: ["Runner", "fox"], reviewer: ["Judge", "heron"], guardian: ["Warden", "bear"] };
  return {
    schema: "alta.universe/0.1",
    manifest: {
      id, order: 50, name, tagline: "Replace this tagline.", version: "0.1.0", languages: ["en", "fr"], fonts: { display: "rounded", body: "grotesk" },
      // At least four words of its own, used nowhere in core/, content/ or client/ (alta lint says which ones are).
      distinctive: ["velmorn", "quessith", "dravalune", "skorrin"],
    },
    vocabulary: {
      kinds: Object.fromEntries(ENTITY_KINDS.map(k => [k, { label: kindLabels[k][0], gloss: kindLabels[k][1] }])),
      roles: Object.fromEntries(AGENT_ROLES.map(r => [r, { label: roleLabels[r][0], creature: roleLabels[r][1] }])),
      avatar: { label: "Wanderer" }, level: { label: "Rank" }, xp: { label: "Renown points" }, edge: { label: "The far shore" }, world: { label: name },
    },
    palette: PALETTE,
    copy: { en: { tagline: "Replace this tagline." }, fr: { tagline: "Remplace cette accroche." } },
    art: {
      schema: "alta.art/0.1",
      ground: { style: "gradient", colors: ["bg", "bg2"], particles: { shape: "dot", count: 200, drift: [1, -1], twinkle: true } },
      core: { ...glyph("orb"), layers: [glyph("ring", "ink")] }, avatar: glyph("drop", "ink"),
      agents: { architect: glyph("leaf", "ok"), operator: glyph("flame", "warn"), reviewer: glyph("crystal", "muted"), guardian: glyph("shell", "accent") },
      kinds: Object.fromEntries(ENTITY_KINDS.filter(k => k !== "core" && k !== "agent").map(k => [k, glyph("poly")])),
      links: { flow: { style: "line", width: 1, color: "line" }, cycle: { style: "dash", width: 1, color: "muted" }, control: { style: "wave", width: 2, color: "accent" } },
    },
    onboarding: onboarding(),
    cinematics: cinematics(),
  };
}

/** The files of a new piece of content. Throws on an unknown genre or a malformed id. */
export function scaffold(genre: Genre, opts: ScaffoldOptions): ScaffoldFile[] {
  if (!ID_RE.test(opts.id)) throw new Error(`id must match ${ID_RE} (lower case, digits and dashes): ${opts.id}`);
  const branch = opts.branch ?? "core";
  if (!/^[a-z][a-z0-9-]{1,40}$/.test(branch)) throw new Error(`branch malformed: ${branch}`);
  switch (genre) {
    case "quest-pack": return [{ path: "quests.json", content: json(questPack(opts.id, branch)) }];
    case "mission": return [{ path: "mission.json", content: json(mission(opts.id, branch)) }];
    case "onboarding": return [{ path: "onboarding.json", content: json(onboarding()) }];
    case "cinematics": return [{ path: "cinematics.json", content: json(cinematics()) }];
    // A pack as a folder (the layout of universes/<id>/ plus art.json, docs/guides/univers.md); one object for the
    // validator (assemblePack).
    case "universe": return Object.entries(splitPack(universe(opts.id) as unknown as UniversePack)).map(([path, v]) => ({ path, content: json(v) }));
    // A content chart: data for the game in its `alta.world` extension, quests or a universe pack.
    case "content-chart": {
      const carry = (opts.carry ?? "quests") as Carry;
      if (!(CARRIES as readonly string[]).includes(carry)) throw new Error(`unknown carry ${carry}: ${CARRIES.join(", ")}`);
      return contentChart(opts.id, carry);
    }
    // A quest pack whose one step signs the player in with a tool's own command line (packages/sdk/src/signin.ts).
    case "signin": {
      const flow = (opts.template ?? "link-code") as SigninFlow;
      if (!(SIGNIN_FLOWS as readonly string[]).includes(flow)) throw new Error(`unknown template ${flow}: ${SIGNIN_FLOWS.join(", ")}`);
      return [{ path: "quests.json", content: json(signinPack(opts.id, branch, flow, opts.tool)) }];
    }
  }
  throw new Error(`unknown genre ${String(genre)}`);
}

/** A content chart that carries quests (one quest to replace) or a universe pack in its `alta.world` extension. */
function contentChart(id: string, carry: Carry): ScaffoldFile[] {
  const quests = {
    schema: "alta.quests/0.3", branch: "core",
    quests: [{
      id: `${id}-welcome`, uid: `core.${id}.welcome`, act: 1, giver: "daemon", main: false,
      title: L(`${title(id)}: first steps`, `${title(id)} : premiers pas`),
      summary: L("Replace this text: what the player learns here.", "Remplace ce texte : ce que le joueur apprend ici."),
      reward: { xp: 30 },
      steps: [{ id: "read", kind: "manual", human: "judge", title: L("Read what this pack is about", "Lire de quoi parle ce pack") }],
    }],
  };
  const chart = {
    ...chartHead(id, "content"), support: { platforms: [{ os: "macos" }, { os: "linux" }, { os: "windows" }], hosted: "ok" },
    capabilities: [],
    parts: [],
    proofs: { ready: [{ type: "chart", id }] },
    extensions: { "alta.world": carry === "universe" ? { universe: universe(id) } : { quests } },
  };
  return [{ path: "chart.json", content: json(chart) }, { path: "README.md", content: chartReadme(id) }];
}
