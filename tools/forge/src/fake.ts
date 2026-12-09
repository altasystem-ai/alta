// The offline forge: a world spec from a description without any network (tests, WORLD_FORGE_FAKE, and the base the
// Claude answer is merged over). Deterministic: the same description gives the same world. A theme is picked from
// the description's words; names are invented from syllables and never taken from an existing work.

import type { ArtDirection, Glyph } from "../../../packages/sdk/src/world/index";
import { sha256 } from "../../../packages/sdk/src/index";
import type { Axis, Bi, Font, WorldSpec } from "./spec";

interface Theme {
  id: string;
  match: RegExp;
  palette: WorldSpec["palette"];
  fonts: [Font, Font];
  syl: string[];
  place: Bi;
  ground: ArtDirection["ground"];
  shapes: { core: Glyph["shape"]; agent: Glyph["shape"][]; module: Glyph["shape"]; auto: Glyph["shape"]; edge: Glyph["shape"]; avatar: Glyph["shape"] };
  kinds: [string, string, string, string, string, string, string, string, string, string, string];
  roles: [string, string][];
  words: { avatar: string; level: string; xp: string; edge: string };
  /** The same words in French, in the same order. */
  fr: { kinds: Theme["kinds"]; roles: [string, string][]; words: Theme["words"] };
}

const P = (bg: string, bg2: string, ink: string, muted: string, accent: string, ok: string, warn: string, bad: string, mock: string, panel: string, panelInk: string, line: string): WorldSpec["palette"] =>
  ({ bg, bg2, ink, muted, accent, ok, warn, bad, mock, panel, panelInk, line });

// Kind labels, in the order: core, agent, module, proposed, automation, automation-orphan, device, account, interface, market, peer.
const THEMES: Theme[] = [
  {
    id: "tide", match: /\b(sea|ocean|tide|reef|coral|wave|harbou?r|island|mer|oc[ée]an|mar[ée]e|r[ée]cif|corail|vague|port|[îi]le|abysse?s?|sous-marin|underwater)\b/i,
    palette: P("#06222e", "#0c3a4a", "#e6f6f4", "#86aeb0", "#4fd1c5", "#7ee0a1", "#f2c46d", "#f2766b", "#f2a93b", "#082a36", "#e6f6f4", "#2f6f7a"),
    fonts: ["rounded", "grotesk"], syl: ["mar", "lo", "thal", "sel", "nu", "ri", "va", "quo", "mer", "lys", "oon", "sa"],
    place: { en: "a reef", fr: "un récif" },
    ground: { style: "bands", colors: ["bg", "bg2", "#0f4a5a"], particles: { shape: "bubble", count: 260, drift: [0, -6], twinkle: false } },
    shapes: { core: "shell", agent: ["leaf", "flame", "crystal", "drop"], module: "blob", auto: "orb", edge: "ring", avatar: "drop" },
    kinds: ["Pearl Grotto", "Keeper", "Lagoon", "Sandbar", "Current", "Drifting current", "Buoy", "Harbour gate", "Conch", "The Tide Market", "Far shoal"],
    roles: [["The Pearl", "nautilus"], ["Coral Builder", "polyp"], ["Current Runner", "dolphin"], ["Deep Reader", "squid"], ["Reef Warden", "turtle"]],
    words: { avatar: "The diver", level: "Depth", xp: "pearls", edge: "The Open Water" },
    fr: {
      kinds: ["Grotte de la Perle", "Gardien", "Lagon", "Banc de sable", "Courant", "Courant à la dérive", "Bouée", "Porte du port", "Conque", "Le Marché des Marées", "Haut-fond lointain"],
      roles: [["La Perle", "nautile"], ["Bâtisseur de corail", "polype"], ["Coureur de courants", "dauphin"], ["Liseur des profondeurs", "calmar"], ["Gardien du récif", "tortue"]],
      words: { avatar: "Le plongeur", level: "Profondeur", xp: "perles", edge: "La Haute Mer" },
    },
  },
  {
    id: "grove", match: /\b(forest|wood|tree|grove|jungle|moss|garden|leaf|for[êe]t|bois|arbre|jardin|mousse|feuille|bosquet|clairi[èe]re)\b/i,
    palette: P("#14210f", "#22361a", "#eef2dc", "#a7b48a", "#c6d85a", "#8fd36a", "#e8b84e", "#d9553e", "#f2a93b", "#1b2a14", "#eef2dc", "#4d6b38"),
    fonts: ["serif", "rounded"], syl: ["fen", "ol", "bram", "wy", "thi", "ash", "lin", "mo", "ver", "dal", "ri", "on"],
    place: { en: "a grove", fr: "un bosquet" },
    ground: { style: "noise", colors: ["bg", "bg2", "#2d4420"], particles: { shape: "leaf", count: 180, drift: [3, 4], twinkle: false } },
    shapes: { core: "leaf", agent: ["leaf", "flame", "crystal", "shell"], module: "spire", auto: "orb", edge: "poly", avatar: "drop" },
    kinds: ["Heartwood", "Elder", "Glade", "Seedling", "Firefly", "Stray firefly", "Standing stone", "Root gate", "Whispering bark", "The Mossy Fair", "Neighbour wood"],
    roles: [["The Heartwood", "stag"], ["Root Weaver", "badger"], ["Glow Keeper", "firefly"], ["Bark Reader", "owl"], ["Thorn Warden", "hedgehog"]],
    words: { avatar: "The walker", level: "Rings", xp: "acorns", edge: "The Treeline" },
    fr: {
      kinds: ["Cœur-de-bois", "Ancien", "Clairière", "Jeune pousse", "Luciole", "Luciole égarée", "Pierre levée", "Porte des racines", "Écorce qui murmure", "La Foire moussue", "Bois voisin"],
      roles: [["Le Cœur-de-bois", "cerf"], ["Tisseur de racines", "blaireau"], ["Gardien des lueurs", "luciole"], ["Liseur d'écorce", "chouette"], ["Gardien des ronces", "hérisson"]],
      words: { avatar: "Le marcheur", level: "Cernes", xp: "glands", edge: "La Lisière" },
    },
  },
  {
    id: "dune", match: /\b(desert|sand|dune|oasis|caravan|sun|d[ée]sert|sable|caravane|soleil|mirage)\b/i,
    palette: P("#2a1a10", "#4a2e18", "#fbeed6", "#c8a882", "#f0a640", "#a6cf6a", "#f2c14e", "#d8553a", "#f2a93b", "#2e1c11", "#fbeed6", "#8a6440"),
    fonts: ["serif", "grotesk"], syl: ["sa", "rah", "qa", "zim", "el", "tor", "ka", "mir", "dun", "esh", "al", "ra"],
    place: { en: "an oasis", fr: "une oasis" },
    ground: { style: "gradient", colors: ["#3a2414", "bg2", "#6a4322"], particles: { shape: "streak", count: 220, drift: [14, 1], twinkle: false } },
    shapes: { core: "star", agent: ["spire", "flame", "crystal", "shell"], module: "poly", auto: "orb", edge: "ring", avatar: "orb" },
    kinds: ["Sun Well", "Elder", "Tent", "Marked ground", "Lantern", "Lost lantern", "Waystone", "Caravan gate", "Signal mirror", "The Spice Bazaar", "Far caravan"],
    roles: [["The Well", "camel"], ["Tent Raiser", "fennec"], ["Road Runner", "hawk"], ["Star Reader", "scarab"], ["Gate Warden", "lion"]],
    words: { avatar: "The traveller", level: "Stars", xp: "dates", edge: "The Shifting Sands" },
    fr: {
      kinds: ["Puits du soleil", "Ancien", "Tente", "Terrain marqué", "Lanterne", "Lanterne perdue", "Pierre de route", "Porte des caravanes", "Miroir à signaux", "Le Bazar aux épices", "Caravane lointaine"],
      roles: [["Le Puits", "chameau"], ["Monteur de tentes", "fennec"], ["Coureur des routes", "faucon"], ["Liseur d'étoiles", "scarabée"], ["Gardien de la porte", "lion"]],
      words: { avatar: "Le voyageur", level: "Étoiles", xp: "dattes", edge: "Les Sables mouvants" },
    },
  },
  {
    id: "neon", match: /\b(city|neon|cyber|street|metro|robot|rain|ville|n[ée]on|rue|m[ée]tro|pluie|futur(e|iste)?|tech)\b/i,
    palette: P("#0b0a18", "#16142e", "#eaf2ff", "#8a8fb8", "#ff3fa4", "#38e8b0", "#ffd447", "#ff5468", "#f2a93b", "#100e22", "#eaf2ff", "#3b3a78"),
    fonts: ["mono", "grotesk"], syl: ["vex", "ko", "zen", "tri", "ax", "nyx", "ro", "qi", "lux", "ta", "vo", "ix"],
    place: { en: "a city", fr: "une ville" },
    ground: { style: "grid", colors: ["bg", "#2a2660"], particles: { shape: "streak", count: 300, drift: [0, 30], twinkle: true } },
    shapes: { core: "poly", agent: ["crystal", "flame", "gear", "shell"], module: "poly", auto: "orb", edge: "ring", avatar: "spire" },
    kinds: ["Core Tower", "Operative", "Block", "Scaffold", "Signal", "Rogue signal", "Terminal", "Access port", "Comm link", "The Night Market", "Other grid"],
    roles: [["The Core", "cat"], ["Grid Builder", "crane"], ["Night Runner", "fox"], ["Code Reader", "raven"], ["Firewall", "wolf"]],
    words: { avatar: "The runner", level: "Clearance", xp: "credits", edge: "The Outer Ring" },
    fr: {
      kinds: ["Tour centrale", "Agent", "Bloc", "Échafaudage", "Signal", "Signal fantôme", "Terminal", "Port d'accès", "Liaison", "Le Marché de nuit", "Autre réseau"],
      roles: [["Le Noyau", "chat"], ["Bâtisseur de réseau", "grue"], ["Coureur de nuit", "renard"], ["Liseur de code", "corbeau"], ["Pare-feu", "loup"]],
      words: { avatar: "Le coureur", level: "Accréditation", xp: "crédits", edge: "L'Anneau extérieur" },
    },
  },
  {
    id: "frost", match: /\b(ice|snow|frost|winter|glacier|polar|north|glace|neige|givre|hiver|nord|banquise|aurore|aurora)\b/i,
    palette: P("#0d1724", "#18283c", "#f1f6ff", "#93a7c0", "#8fd3ff", "#8fe3c0", "#ffd27a", "#ff7a8a", "#f2a93b", "#122033", "#f1f6ff", "#3c5a7a"),
    fonts: ["grotesk", "grotesk"], syl: ["is", "kar", "vin", "sol", "hel", "fro", "ny", "tun", "bry", "il", "da", "or"],
    place: { en: "an ice field", fr: "un champ de glace" },
    ground: { style: "gradient", colors: ["bg", "bg2", "#24405e"], particles: { shape: "flake", count: 320, drift: [2, 8], twinkle: true } },
    shapes: { core: "crystal", agent: ["crystal", "flame", "star", "shell"], module: "spire", auto: "orb", edge: "poly", avatar: "drop" },
    kinds: ["Hearth Cairn", "Keeper", "Igloo", "Snow outline", "Aurora", "Stray aurora", "Cairn", "Ice gate", "Horn", "The Frost Fair", "Far camp"],
    roles: [["The Hearth", "bear"], ["Ice Mason", "beaver"], ["Sled Runner", "husky"], ["Star Watcher", "owl"], ["Gate Keeper", "walrus"]],
    words: { avatar: "The wanderer", level: "Seasons", xp: "embers", edge: "The White Edge" },
    fr: {
      kinds: ["Cairn du foyer", "Gardien", "Igloo", "Tracé dans la neige", "Aurore", "Aurore égarée", "Cairn", "Porte de glace", "Cor", "La Foire du givre", "Camp lointain"],
      roles: [["Le Foyer", "ours"], ["Maçon de glace", "castor"], ["Coureur de traîneau", "husky"], ["Guetteur d'étoiles", "chouette"], ["Gardien de la porte", "morse"]],
      words: { avatar: "Le vagabond", level: "Saisons", xp: "braises", edge: "La Bordure blanche" },
    },
  },
  {
    id: "sky", match: /./,
    palette: P("#0d0f22", "#1a1d3d", "#eef0ff", "#9096c4", "#b59cff", "#7fe0b0", "#f2c46d", "#f2766b", "#f2a93b", "#121530", "#eef0ff", "#3a3f78"),
    fonts: ["rounded", "grotesk"], syl: ["ae", "lu", "ce", "ri", "an", "vel", "om", "sei", "ra", "il", "no", "ea"],
    place: { en: "a sky", fr: "un ciel" },
    ground: { style: "gradient", colors: ["bg", "bg2"], particles: { shape: "dot", count: 400, drift: [1, -1], twinkle: true } },
    shapes: { core: "orb", agent: ["leaf", "flame", "crystal", "shell"], module: "poly", auto: "orb", edge: "ring", avatar: "drop" },
    kinds: ["Bright Heart", "Keeper", "Isle", "Cloud sketch", "Kite", "Lost kite", "Anchor", "Sky gate", "Bell", "The Floating Fair", "Far isle"],
    roles: [["The Heart", "moth"], ["Isle Builder", "swift"], ["Wind Runner", "kite"], ["Cloud Reader", "heron"], ["Storm Warden", "griffin"]],
    words: { avatar: "The glider", level: "Altitude", xp: "feathers", edge: "The Low Clouds" },
    fr: {
      kinds: ["Cœur lumineux", "Gardien", "Île", "Esquisse de nuage", "Cerf-volant", "Cerf-volant perdu", "Ancre", "Porte du ciel", "Cloche", "La Foire flottante", "Île lointaine"],
      roles: [["Le Cœur", "phalène"], ["Bâtisseur d'îles", "martinet"], ["Coureur des vents", "milan"], ["Liseur de nuages", "héron"], ["Gardien des orages", "griffon"]],
      words: { avatar: "Le planeur", level: "Altitude", xp: "plumes", edge: "Les Nuages bas" },
    },
  },
];

const GLOSS = [
  "the heart of the world: the one you talk to", "one of the four around the heart", "a module: one thing the world can do",
  "a module not validated yet", "an automation: a job that runs by itself", "an automation nobody owns", "a device linked to the system",
  "an online account", "a way to talk to the system", "the shared library and shop", "another owner's world",
];
const GLOSS_FR = [
  "le cœur du monde : celui à qui tu parles", "l'un des quatre autour du cœur", "un module : une chose que le monde sait faire",
  "un module pas encore validé", "une automatisation : une tâche qui tourne seule", "une automatisation sans propriétaire", "un appareil relié au système",
  "un compte en ligne", "un moyen de parler au système", "la bibliothèque et la boutique partagées", "le monde d'un autre propriétaire",
];
const ROLE_GLOSS_FR = ["Terre · la mémoire, celui à qui tu parles", "Bois · construit ce qui manque", "Feu · fait tourner la journée", "Métal · vérifie chaque travail", "Eau · garde les clés et les sauvegardes"];
const ROLE_GLOSS = ["Earth · memory, the one you talk to", "Wood · builds what is missing", "Fire · runs the day", "Metal · checks every work", "Water · guards the keys and the backups"];

export function themeOf(description: string): Theme {
  return THEMES.find(t => t.match.test(description)) ?? THEMES[THEMES.length - 1];
}

/** A small deterministic generator from a text. */
function seeded(text: string) {
  let i = 0;
  const h = sha256(text);
  return () => { const v = parseInt(sha256(h + i++).slice(0, 8), 16); return v / 0x100000000; };
}

/** An invented word from a theme's syllables: 2 or 3 syllables, letters only. */
export function inventWord(syl: string[], rnd: () => number, n = 2 + Math.floor(rnd() * 2)): string {
  let w = "";
  let prev = -1;
  for (let i = 0; i < n; i++) { let k = Math.floor(rnd() * syl.length); if (k === prev) k = (k + 1 + Math.floor(rnd() * (syl.length - 1))) % syl.length; prev = k; w += syl[k]; }
  return w.replace(/(.)\1\1+/g, "$1$1");
}
const cap = (w: string) => w[0].toUpperCase() + w.slice(1);

/**
 * The offline spec of a description. `taken(word)` says whether an invented word cannot be used (a neutral word,
 * a name already there): it is invented again.
 */
export function fakeSpec(description: string, axes: readonly Axis[] = [], taken: (w: string) => boolean = () => false): WorldSpec {
  const th = themeOf(description);
  const rnd = seeded(description.trim().toLowerCase());
  const fresh = (n?: number) => { for (let i = 0; i < 40; i++) { const w = inventWord(th.syl, rnd, n); if (w.length >= 4 && !taken(w)) return w; } return inventWord(th.syl, rnd, 4) + "a"; };
  const name = cap(fresh(3));
  const distinctive = [name.toLowerCase()];
  while (distinctive.length < 6) { const w = fresh(); if (!distinctive.includes(w)) distinctive.push(w); }
  const [w1, w2, w3] = distinctive.slice(1).map(cap);
  const place = th.place;
  const g = (shape: Glyph["shape"], size: number, f: Glyph["fill"], extra: Partial<Glyph> = {}): Glyph => ({ shape, size, fill: f, ...extra });
  const agentFills: Glyph["fill"][] = ["ok", "warn", "ink", "accent"];
  const art: ArtDirection = {
    schema: "alta.art/0.1",
    ground: th.ground,
    core: g(th.shapes.core, 70, "accent", { stroke: "ink", glow: 0.7, spin: 0.1, layers: [g("ring", 96, "accent", { glow: 0.2 }), g("orb", 22, "ink")] }),
    avatar: g(th.shapes.avatar, 18, "ink", { glow: 0.4 }),
    agents: {
      architect: g(th.shapes.agent[0], 36, agentFills[0], { glow: 0.4 }), operator: g(th.shapes.agent[1], 36, agentFills[1], { glow: 0.4, wobble: 0.2 }),
      reviewer: g(th.shapes.agent[2], 36, agentFills[2], { glow: 0.3 }), guardian: g(th.shapes.agent[3], 36, agentFills[3], { glow: 0.4 }),
    },
    kinds: {
      module: g(th.shapes.module, 28, "accent", { sides: 6, glow: 0.2 }), proposed: g(th.shapes.module, 24, "mock", { sides: 6 }),
      automation: g(th.shapes.auto, 9, "ok", { glow: 0.5 }), "automation-orphan": g(th.shapes.auto, 8, "muted", { glow: 0.2 }),
      device: g(th.shapes.edge, 22, "muted", { sides: 4 }), account: g("ring", 22, "accent"), interface: g("orb", 18, "ink", { glow: 0.5 }),
      market: g("star", 40, "accent", { sides: 5, glow: 0.5, spin: 0.05 }), peer: g("blob", 26, "line", { wobble: 0.4 }),
    },
    links: { flow: { style: "line", width: 1.2, color: "line" }, cycle: { style: "dots", width: 1, color: "muted" }, control: { style: "wave", width: 1.6, color: "accent" } },
    light: { vignette: 0.5, fog: 0.1 },
  };
  const kinds = ["core", "agent", "module", "proposed", "automation", "automation-orphan", "device", "account", "interface", "market", "peer"] as const;
  const roles = ["daemon", "architect", "operator", "reviewer", "guardian"] as const;
  const spec: WorldSpec = {
    name,
    tagline: { en: `Every mind is ${place.en}.`, fr: `Chaque esprit est ${place.fr}.` },
    distinctive,
    fonts: { display: th.fonts[0], body: th.fonts[1] },
    palette: th.palette,
    kinds: Object.fromEntries(kinds.map((k, i) => [k, { label: th.kinds[i], gloss: GLOSS[i], fr: { label: th.fr.kinds[i], gloss: GLOSS_FR[i] } }])) as WorldSpec["kinds"],
    roles: Object.fromEntries(roles.map((r, i) => [r, {
      label: th.roles[i][0], creature: th.roles[i][1], gloss: ROLE_GLOSS[i],
      fr: { label: th.fr.roles[i][0], creature: th.fr.roles[i][1], gloss: ROLE_GLOSS_FR[i] },
    }])) as WorldSpec["roles"],
    avatar: { label: th.words.avatar, gloss: "you, walking your own world", fr: { label: th.fr.words.avatar, gloss: "toi, qui marches dans ton propre monde" } },
    level: { label: th.words.level, gloss: "how far you have come", fr: { label: th.fr.words.level, gloss: "le chemin parcouru" } },
    xp: { label: th.words.xp, gloss: "earned only when a quest is true on your machine", fr: { label: th.fr.words.xp, gloss: "gagné seulement quand une quête est vraie sur ta machine" } },
    edge: { label: th.words.edge, gloss: "the border with the real world: devices and accounts", fr: { label: th.fr.words.edge, gloss: "la frontière avec le monde réel : appareils et comptes" } },
    world: { label: name, gloss: "your whole system", fr: { label: name, gloss: "tout ton système" } },
    intro: [
      { en: `Every mind is ${place.en}. Yours is called ${name}.`, fr: `Chaque esprit est ${place.fr}. Le tien s'appelle ${name}.` },
      { en: `At its heart, ${th.roles[0][0]} listens and remembers.`, fr: `En son cœur, ${th.fr.roles[0][0]} écoute et se souvient.` },
      { en: "Everything you see here is something real on your machine.", fr: "Tout ce que tu vois ici est quelque chose de réel sur ta machine." },
    ],
    givers: {
      daemon: { en: `${th.roles[0][0]} stirs. "Talk to me: I keep everything for you."`, fr: `${th.fr.roles[0][0]} s'éveille. « Parle-moi : je garde tout pour toi. »` },
      architect: { en: `${th.roles[1][0]} spreads a plan. "Name what is missing, and I'll build it."`, fr: `${th.fr.roles[1][0]} déplie un plan. « Dis-moi ce qui manque, je le construis. »` },
      operator: { en: `${th.roles[2][0]} is already moving. "The day starts early. Shall we?"`, fr: `${th.fr.roles[2][0]} est déjà en route. « La journée commence tôt. On y va ? »` },
      reviewer: { en: `${th.roles[3][0]} looks twice. "Nothing leaves ${name} unchecked."`, fr: `${th.fr.roles[3][0]} regarde deux fois. « Rien ne quitte ${name} sans être vérifié. »` },
      guardian: { en: `${th.roles[4][0]} stands at the gate. "Your keys and your memory are safe with me."`, fr: `${th.fr.roles[4][0]} se tient à la porte. « Tes clés et ta mémoire sont en sûreté avec moi. »` },
    },
    hello: [
      { en: `Welcome to ${name}. You made it.`, fr: `Bienvenue à ${name}. Tu es arrivé·e.` },
      { en: `This ${place.en.replace(/^an? /, "")} is your system: everything here is real.`, fr: `Ce monde est ton système : tout ici est réel.` },
      { en: "I'll guide you, one quest after another.", fr: "Je vais te guider, une quête après l'autre." },
    ],
    awake: { en: `I'm awake. ${name} breathes again.`, fr: `Je suis réveillé. ${name} respire à nouveau.` },
    farewell: [
      { en: `The prologue is over. ${name} is yours now.`, fr: `Le prologue est fini. ${name} est à toi maintenant.` },
      { en: "Your next quest is at the top right. Click on everything: I'm here.", fr: "Ta prochaine quête est en haut à droite. Clique sur tout : je suis là." },
    ],
    trailer: {
      cards: [{ en: `Every mind is ${place.en}.`, fr: `Chaque esprit est ${place.fr}.` }, { en: name, fr: name }],
      lines: [
        { who: "daemon", text: { en: `I am ${th.roles[0][0]}. I remember everything ${name} holds.`, fr: `Je suis ${th.fr.roles[0][0]}. Je me souviens de tout ce que ${name} contient.` } },
        { who: "architect", text: { en: `${w1} or ${w2}: name it, I'll build it.`, fr: `${w1} ou ${w2} : nomme-le, je le construis.` } },
        { who: "guardian", text: { en: `And I keep watch over ${w3}.`, fr: `Et je veille sur ${w3}.` } },
      ],
      recap: [
        { en: `${name} is your machine, drawn as ${place.en}.`, fr: `${name}, c'est ta machine, dessinée comme ${place.fr}.` },
        { en: "Each quest you finish is something real that now works.", fr: "Chaque quête finie est quelque chose de réel qui marche désormais." },
      ],
    },
    art,
  };
  if (axes.length) spec.axes = Object.fromEntries(axes.map(a => [a, AXIS_LINES[a](name, { en: th.roles[0][0], fr: th.fr.roles[0][0] })]));
  return spec;
}

/** The first lines of each axis's guide, in the world's own names. */
export const AXIS_LINES: Record<Axis, (name: string, heart: Bi) => Bi[]> = {
  agent: n => [{ en: `Hi. ${n} already runs.`, fr: `Salut. ${n} tourne déjà.` }, { en: "Three steps and your agent answers you. The clock is running.", fr: "Trois étapes et ton agent te répond. Le chrono tourne." }],
  cockpit: n => [{ en: `First, a look at ${n}: what runs, what waits, what is broken.`, fr: `D'abord, un coup d'œil sur ${n} : ce qui tourne, ce qui attend, ce qui est cassé.` }, { en: "Then we fix the first thing together.", fr: "Puis on répare la première chose ensemble." }],
  fleet: (n, h) => [{ en: `${h.en} is not alone: four agents work in ${n}.`, fr: `${h.fr} n'est pas seul : quatre agents travaillent dans ${n}.` }, { en: "Meet your team, then choose who starts.", fr: "Rencontre ton équipe, puis choisis qui commence." }],
  open: n => [{ en: `${n} is open: every check you see is a real command, and you can read it.`, fr: `${n} est ouvert : chaque vérification est une vraie commande, et tu peux la lire.` }, { en: "Nothing hidden. Let's go.", fr: "Rien de caché. On y va." }],
  play: (n, h) => [{ en: `Once, ${n} was asleep.`, fr: `Autrefois, ${n} dormait.` }, { en: `${h.en} waited for someone to wake it. That someone is you.`, fr: `${h.fr} attendait qu'on vienne le réveiller. Cette personne, c'est toi.` }],
  store: n => [{ en: `${n} is ready. Your first piece is waiting in the shop.`, fr: `${n} est prêt. Ta première pièce t'attend à la boutique.` }, { en: "Install it, and watch it appear.", fr: "Installe-la, et regarde-la apparaître." }],
};
