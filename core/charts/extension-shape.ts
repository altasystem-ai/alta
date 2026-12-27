// The shape of what Alta OS reads in the extensions of a chart (`ai.altasystem.engine`, `.output`, `.store`): which
// field is an object, which one a list, and of what. Read before anything else, so that a chart with a field of the
// wrong type is told so, where it is written, and the rest of the engine only ever meets the shapes it walks through.
// What a field may say is checked after, by core/charts/chart.ts; a field not named here is checked there alone.

type Shape =
  | { is: "string" } | { is: "words" }
  | { is: "object"; fields: Record<string, Shape>; need?: string }
  | { is: "list"; of?: Shape }
  | { is: "by-id"; of: Shape };
export interface ShapeProblem { field: string; msg: string }

const S: Shape = { is: "string" };
/** A text: a string, or one per language. */
const WORDS: Shape = { is: "words" };
const O = (fields: Record<string, Shape> = {}, need?: string): Shape => ({ is: "object", fields, need });
const L = (of?: Shape): Shape => ({ is: "list", of });
const M = (of: Shape): Shape => ({ is: "by-id", of });

const WHEN = O({ is: L() });
const RESOURCES = O();
const ENGINE = O({
  agents: M(O({ files: L(S), tools: L(S), exec: O({ allow: L(O()) }), instance: L(S), skills: L(S), fallbacks: L(S), when: WHEN, threads: O(), watch: O(), engine: O() })),
  automations: M(O({ message: S, when: WHEN })),
  needs: M(O({ accept: L(S), prefer: L(S), features: L(S), sites: L(S) })),
  values: M(O({ choices: M(O()), soon: M(WORDS), when: WHEN })),
  plugins: M(O()),
  signins: M(O({ args: O(), proof: O(), requires: L(S), when: WHEN })),
  parts: L(O({ args: O(), requires: L(S), proof: L(O()), when: WHEN, resources: RESOURCES })),
  proofs: O({ installed: L(O()), ready: L(O()), alive: L(O({ check: O(), repair: L(S), when: WHEN })) }),
  repairs: L(O({ args: O() })),
  services: L(O({ health: O(), when: WHEN })),
  external: O({ services: L(O({ hosts: L(S), phase: L(S), data: L(S), when: WHEN })) }),
  support: O({ platforms: L(O({ arch: L(S) })), needs: L(S) }, "platforms"),
  requires: O({ runtime: O(), charts: L(O({ when: WHEN })) }),
  resources: RESOURCES, hooks: M(O()), package: O(), main: O({ requires: L(S), roles: O() }), space: O(), knowledge: O(), personalize: O(),
  groups: L(O({ values: L(S) })), events: L(O()), flows: L(S), uses: L(S), models: L(S),
});
const OUTPUT = O({ output: O(), personalize: O() });
const STORE = O({ categories: L(S), previews: L(O({ when: WHEN })), connects: O() });
const SHAPES: Readonly<Record<string, Shape>> = { "ai.altasystem.engine": ENGINE, "ai.altasystem.output": OUTPUT, "ai.altasystem.store": STORE };

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** The fields of the extensions this engine reads that are not of the type it reads, each where it is written. */
export function extensionShapeProblems(extensions: Record<string, unknown>): ShapeProblem[] {
  const out: ShapeProblem[] = [];
  const say = (field: string, msg: string) => void out.push({ field, msg });
  const walk = (v: unknown, s: Shape, at: string): void => {
    switch (s.is) {
      case "string": if (typeof v !== "string") say(at, "a string"); return;
      case "words": if (typeof v !== "string" && !isObj(v)) say(at, `a string, or one per language: { "en": "…", "fr": "…" }`); return;
      case "list":
        if (!Array.isArray(v)) say(at, "a list");
        else if (s.of) for (const [i, x] of v.entries()) walk(x, s.of, `${at}[${i}]`);
        return;
      case "by-id":
        if (!isObj(v)) say(at, `an object: { "<id>": … }`);
        else for (const [k, x] of Object.entries(v)) if (k !== "$comment") walk(x, s.of, `${at}.${k}`);
        return;
      case "object":
        if (!isObj(v)) say(at, "an object");
        else for (const [k, x] of Object.entries(s.fields)) if (v[k] === undefined && k === s.need) say(`${at}.${k}`, "needed here"); else if (v[k] !== undefined) walk(v[k], x, `${at}.${k}`);
    }
  };
  for (const [name, shape] of Object.entries(SHAPES)) if (isObj(extensions[name])) walk(extensions[name], shape, `extensions.${name}`);
  return out;
}
