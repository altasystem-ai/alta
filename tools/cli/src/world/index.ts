// `alta world …`: the commands that author and preview Alta World content (quest packs, guides, cinematics,
// universes, missions, sign-in steps). An app of the protocol: importing this file registers its command group, its
// option of `alta lint` and its lint scope on the engine CLI (main.ts never imports it). Its docs live in the World
// space (https://docs.altasystem.ai/world/reference/cli/).
import { DOCS_URL, SIGNIN_FLOWS, SIGNIN_TOOL_IDS } from "../../../../packages/sdk/src/index";
import { CARRIES, GENRES, RESERVED_GENRES, resolveGenre, scaffold } from "../../../../packages/sdk/src/world/index";
import { COMMANDS, EXIT, registerGroup, registerLintOption, writeSkeleton, type CommandSpec, type IO } from "../main";
import { template } from "../release";
import { dev } from "./dev";
import { registerWorldLint } from "./lint";
import { GAME_RENDERER } from "./template";

const WORLD_CLI = `${DOCS_URL}/world/reference/cli`;
const str = (v: string | true | undefined) => (typeof v === "string" ? v : undefined);
const TEMPLATE = COMMANDS.find(c => c.verb === "template")!;

export const WORLD_COMMANDS: CommandSpec[] = [
  { verb: "world new", usage: "alta world new <genre> <dir> [--id <id>] [--branch <branch>] [--template <flow>] [--tool <id>] [--carry <what>] [--force]",
    summary: `creates Alta World content from a skeleton; genres: ${GENRES.join(", ")}`,
    args: [{ name: "genre", required: true, description: `What to create: ${GENRES.join(", ")}.` }, { name: "dir", required: true, description: "The folder to write the files into (created if missing)." }],
    options: [
      { name: "id", type: "string", default: "the folder's name", description: "The content's id: lower-case letters, digits and dashes, 2 to 32 characters, starting with a letter." },
      { name: "branch", type: "string", default: "core", description: "The branch a quest pack or a mission adds its quests to." },
      { name: "template", type: "string", default: "link-code", description: `signin: the sign-in template, one of ${SIGNIN_FLOWS.join(", ")}.` },
      { name: "tool", type: "string", default: "the template's own", description: `signin: the tool, one of ${SIGNIN_TOOL_IDS.join(", ")} that offers the template.` },
      { name: "carry", type: "string", default: "quests", description: `content-chart: what its alta.world extension carries, one of ${CARRIES.join(", ")}.` },
      { name: "force", type: "flag", description: "Overwrite files that already exist." },
    ],
    examples: [{ title: "A quest pack, with a step that does it (inputs, run, check)", command: "alta world new quest-pack my-pack" }, { title: "A universe, as a folder of data", command: "alta world new universe my-world" }, { title: "A sign-in step: a device code shown to the player", command: "alta world new signin my-login --template device-code --tool gh" }],
    docs: `${WORLD_CLI}/world-new`, space: "world" },
  { verb: "world dev", usage: "alta world dev <dir> [--port <n>] [--prepare-only] [--keep]",
    summary: "plays the game in demo with this content, in a temporary copy, read only",
    args: [{ name: "dir", required: true, description: "The folder (or file) of content to play with." }],
    options: [
      { name: "port", type: "number", default: "a free port", description: "The port of the game server, 1024 to 65535." },
      { name: "prepare-only", type: "flag", description: "Stage the game and stop, without starting the server." },
      { name: "keep", type: "flag", description: "Keep the temporary copy when the server stops." },
    ],
    examples: [{ title: "Play your content in the game", command: "alta world dev my-pack" }, { title: "Stage the game only (for a test)", command: "alta world dev my-pack --prepare-only" }],
    docs: `${WORLD_CLI}/world-dev`, space: "world" },
  { verb: "world template", usage: "alta world template <dir> [--values <file>] [--bind <need=provider,…>] [--local-only] [--host <host>] [--runtime <id>] [--json]",
    summary: "what installing the chart does, as the game shows it: its quests, steps and achievements (read only; the same plan as alta template)",
    args: TEMPLATE.args,
    options: TEMPLATE.options.filter(o => o.name !== "consent"),
    examples: [{ title: "As the game shows it", command: "alta world template my-agent" }, { title: "For a script", command: "alta world template my-agent --json" }],
    docs: `${WORLD_CLI}/world-template`, space: "world" },
];

async function run(spec: CommandSpec, pos: string[], opt: Record<string, string | true>, io: IO): Promise<number> {
  const usage = () => { io.err(`usage: ${spec.usage}`); return EXIT.usage; };
  if (spec.verb === "world new") {
    const [g, dir] = pos;
    if (g && RESERVED_GENRES[g]) { io.err(`alta world new ${g}: not in this version: ${RESERVED_GENRES[g]}.`); return EXIT.notYet; }
    const genre = g ? resolveGenre(g) : undefined;
    if (!genre || !dir || pos.length > 2) { io.err(`usage: alta world new <${GENRES.join("|")}> <dir> [--id <id>]${g && !genre ? `\nunknown genre ${g}` : ""}`); return EXIT.usage; }
    return writeSkeleton(dir, str(opt.id), !!opt.force, io,
      id => scaffold(genre, { id, branch: str(opt.branch), template: str(opt.template), tool: str(opt.tool), carry: str(opt.carry) }),
      (d, id) => `(${genre}, id ${id})\nnext: edit the texts, then \`alta lint ${d}\`, then \`alta world dev ${d}\``);
  }
  if (spec.verb === "world dev") {
    const [dir] = pos;
    if (!dir || pos.length > 1) return usage();
    const port = str(opt.port) ? Number(opt.port) : undefined;
    if (port !== undefined && !(Number.isInteger(port) && port > 1023 && port < 65536)) { io.err("--port must be a number from 1024 to 65535"); return EXIT.usage; }
    return dev(dir, { cwd: io.cwd, port, prepareOnly: !!opt["prepare-only"], keep: !!opt.keep, out: io.out, err: io.err });
  }
  // world template
  const [dir] = pos;
  if (!dir || pos.length > 1) return usage();
  return template(dir, { host: str(opt.host), values: str(opt.values), json: !!opt.json, bind: str(opt.bind), localOnly: !!opt["local-only"], runtime: str(opt.runtime) }, io, GAME_RENDERER);
}

/** Registers the World group, its `alta lint --game` option and its lint scope (idempotent). */
export function registerWorldCli(): void {
  registerGroup({ verb: "world", summary: "authors and previews Alta World content", space: "world", commands: WORLD_COMMANDS, run });
  registerLintOption({ name: "game", type: "string", default: "the repository's game", description: "The game file to check quest packs against.", space: "world" });
  registerWorldLint();
}

registerWorldCli();
