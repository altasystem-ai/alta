// The flow `learn-topic` of the module library (modules/library/flows/learn-topic): from a subject to a skill kept in
// the library. Run on the local engine in a temporary home, with fake agents (no model is called) and a fake
// `alta-library` (no book is fetched): the list a step writes, one note per book, the loop back of a review, a book
// with no text, the skill's revisions.
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { checkFlow, type Flow } from "../core/flows/flow";
import { checkChart } from "../core/charts/chart";

const MODULE = join(__dirname, "../modules/library");
const FLOW = join(MODULE, "flows/learn-topic");
const flow = JSON.parse(readFileSync(join(FLOW, "flow.json"), "utf8")) as Flow;
const chart = JSON.parse(readFileSync(join(MODULE, "chart.json"), "utf8"));

// `alta-library`, faked: `root` prints the library's folder; `get` finds the books named in $HOME/fake-books (one
// file per book id) and splits them into one chapter, and reports any other as on sale only.
const FAKE = `#!/bin/sh
root="$HOME/alta_system/library"
case "$1" in
  root) echo "$root" ;;
  get)
    slug=""; prev=""
    for a in "$@"; do [ "$prev" = "--slug" ] && slug=$a; prev=$a; done
    if [ -f "$HOME/fake-books/$slug.txt" ]; then
      mkdir -p "$root/books/$slug/chapters" "$root/_sources/$slug"
      cp "$HOME/fake-books/$slug.txt" "$root/books/$slug/chapters/01.txt"
      printf '# %s: chapters\\n\\nSource format: txt · chapters: 1 · words: 9\\n\\n| # | Title | Cite as | File | Words | wc -w |\\n|---|---|---|---|---|---|\\n| 1 | Chapter 1 | 1 | 01.txt | 9 | 9 |\\n' "$slug" > "$root/books/$slug/chapters/INDEX.md"
      echo '{"channel":"inbox","licence":"user-supplied copy"}' > "$root/_sources/$slug/source.json"
      echo "CHOSEN inbox:$slug.txt | inbox | user-supplied copy | $slug -> $slug"; echo "OK $slug | 1 chapters | 9 words"; echo END
    else
      echo "NEEDS_PURCHASE store:$slug | $slug | 12 EUR"; echo "FAIL no downloadable copy"; exit 2
    fi ;;
  *) echo "FAIL unknown command $1"; exit 1 ;;
esac
`;

describe("the module library", () => {
  it("its chart and its flow are valid; the reader has no web and no command, the reviewer writes nothing", () => {
    expect(checkChart(chart).filter((p: any) => p.level !== "warning")).toEqual([]);
    const files = ["flow.json", ...flow.steps.flatMap(s => [s.brief, s.run].filter(Boolean) as string[]), "scripts/lib.mjs"];
    for (const f of files) expect(existsSync(join(FLOW, f)), f).toBe(true);
    expect(checkFlow(flow, { files, agents: chart.agents.map((a: any) => a.id) })).toEqual([]);
    const tools = (id: string) => flow.steps.filter(s => s.agent === id).flatMap(s => s.tools ?? []);
    expect(new Set(tools("library-reader"))).toEqual(new Set(["fs.read", "fs.write"]));
    expect(new Set(tools("library-reviewer"))).toEqual(new Set(["fs.read"]));
    const allowed = (id: string) => chart.agents.find((a: any) => a.id === id).permissions.tools;
    for (const s of flow.steps.filter(x => x.by === "agent")) for (const t of s.tools ?? []) expect(allowed(s.agent!).allow, `${s.id}: ${t}`).toContain(t);
    expect(allowed("library-reader").deny).toEqual(expect.arrayContaining(["shell.run", "web.search", "web.fetch", "channel.send"]));
  });
});

describe("learn-topic on the local engine, with fake agents and a fake alta-library", () => {
  const home = mkdtempSync(join(tmpdir(), "alta-library-flow-"));
  const before = { HOME: process.env.HOME, ALTA_USER_HOME: process.env.ALTA_USER_HOME, ALTA_FLOWS_HOME: process.env.ALTA_FLOWS_HOME };
  const lib = join(home, "alta_system/library");
  const skills = join(home, ".local/share/alta/skills");
  let engine: any;
  const asked: string[] = [];
  let reviews = 0;

  // What each step's agent would write, with no model: the files its brief asks for.
  const agent = async (id: string, text: string, ctx: any) => {
    const { step, item, writes, reads, round } = ctx.input;
    asked.push(`${id}:${step}${item ? `@${item}` : ""}:r${round}`);
    const put = (name: string, file: string, body: string) => { mkdirSync(join(writes[name], file, ".."), { recursive: true }); writeFileSync(join(writes[name], file), body); };
    if (step === "select") {
      const known = JSON.parse(readFileSync(join(reads.known, "known.json"), "utf8"));
      const named = /- books: ([^\n]+)/.exec(text)?.[1] ?? "";
      const items = named.includes("Third") ? [{ id: "wu-third-book", title: "Third Book", author: "Wu" }]
        : [{ id: "lao-standing-like-a-tree", title: "Standing Like a Tree", author: "Lao" }, { id: "yang-root-of-qigong", title: "The Root of Qigong", author: "Yang" }];
      put("list", "items.json", JSON.stringify({ items: items.filter(i => !known.books.some((b: any) => b.id === i.id)) }));
      put("list", "list.md", "the list");
      return { ok: true, reply: '{"note":"books"}' };
    }
    if (step === "survey") { put("survey", "survey.md", `# ${item}\n\n## Sources\n- https://example.org/${item}`); return { ok: true, reply: '{"note":"1 sources"}' }; }
    if (step === "read") {
      const source = JSON.parse(readFileSync(join(reads.source, "source.json"), "utf8"));
      const basis = source.state === "text" ? "text" : "public";
      const from = basis === "text" ? readFileSync(join(reads.source, "chapters/01.txt"), "utf8").trim() : "from the survey";
      put("notes", "note.md", `---\nbook: ${item}\nbasis: ${basis}\n---\n# ${item}\n\n## Essentials\n${from} (round ${round})\n`);
      return { ok: true, reply: `{"note":"basis ${basis}"}` };
    }
    if (step === "review") {
      const first = item === "yang-root-of-qigong" && ++reviews === 1;
      return { ok: true, reply: first ? '{"verdict":"no","comment":"say the book was not read"}' : '{"verdict":"yes"}' };
    }
    if (step === "synthesize") { put("synthesis", "synthesis.md", `# map of ${Object.keys(reads.notes).join(", ")}`); return { ok: true, reply: '{"note":"map"}' }; }
    if (step === "build") {
      const known = JSON.parse(readFileSync(join(reads.known, "known.json"), "utf8"));
      const books = [...known.books.map((b: any) => b.id), ...Object.keys(reads.notes)];
      put("skill", "SKILL.md", `---\nname: qigong\ndescription: Answer questions on qigong from the books read.\n---\n\n# Qigong\n\nFrom ${books.join(", ")}.\n`);
      put("skill", "skill.json", JSON.stringify({ name: "qigong", topic: "Qigong", books: books.map(id => ({ id })) }));
      for (const b of books) put("skill", `references/${b}.md`, `# ${b}`);
      return { ok: true, reply: '{"note":"skill"}' };
    }
    if (step === "check") return { ok: true, reply: '{"verdict":"yes"}' };
    return { ok: false, error: `no fake for ${step}` };
  };

  beforeAll(async () => {
    process.env.HOME = home;
    process.env.ALTA_USER_HOME = home;
    process.env.ALTA_FLOWS_HOME = join(home, "flows");
    mkdirSync(join(home, ".local/bin"), { recursive: true });
    writeFileSync(join(home, ".local/bin/alta-library"), FAKE);
    chmodSync(join(home, ".local/bin/alta-library"), 0o755);
    mkdirSync(join(home, "fake-books"), { recursive: true });
    writeFileSync(join(home, "fake-books/lao-standing-like-a-tree.txt"), "Stand like a tree and let the breath settle.\n");
    writeFileSync(join(home, "fake-books/wu-third-book.txt"), "A third book, short.\n");
    const { createLocalEngine } = await import("../server/flows/local.mjs" as any);
    const store = await import("../server/flows/store.mjs" as any);
    store.approve(FLOW);
    engine = createLocalEngine({ agents: agent });
  });
  afterAll(() => { for (const [k, v] of Object.entries(before)) if (v === undefined) delete process.env[k]; else process.env[k] = v; });

  it("a subject: two books chosen, one with its text and one without, a note sent back once, the skill at revision 1", async () => {
    const run = engine.start({ folder: FLOW, inputs: { topic: "Qigong" }, id: "20261214-qigong" });
    await engine.idle(run.id);
    const now = engine.get(run.id);
    expect(now.error).toBeUndefined();
    expect(now.state).toBe("done");
    expect(now.lists.list.map((i: any) => i.id)).toEqual(["lao-standing-like-a-tree", "yang-root-of-qigong"]);
    expect(now.steps.stock.state).toBe("skipped");
    expect(now.steps["acquire@lao-standing-like-a-tree"].note).toBe("1 chapters, 9 words");
    expect(now.steps["acquire@yang-root-of-qigong"].note).toBe("no text: on sale only");
    // the note of the book with no text is sent back once, and only that one is written again
    expect(asked.filter(a => a.startsWith("library-reader:read@yang-root-of-qigong"))).toEqual(["library-reader:read@yang-root-of-qigong:r1", "library-reader:read@yang-root-of-qigong:r2"]);
    expect(asked.filter(a => a.startsWith("library-reader:read@lao"))).toHaveLength(1);
    const note = (id: string) => readFileSync(join(lib, "books", id, "notes/qigong.md"), "utf8");
    expect(note("lao-standing-like-a-tree")).toContain("basis: text");
    expect(note("lao-standing-like-a-tree")).toContain("Stand like a tree");
    expect(note("yang-root-of-qigong")).toContain("basis: public");
    const shelf = JSON.parse(readFileSync(engine.file(run.id, "work/shelf/shelf.json"), "utf8"));
    expect(shelf).toMatchObject({ slug: "qigong", skill: "qigong", books: 2, added: 2 });
    // the engine kept the skill the flow names in `skills`: revision 1 in the machine's store
    expect(now.skills).toEqual([{ name: "skill", skill: "qigong", revision: 1 }]);
    const kept = JSON.parse(readFileSync(join(skills, "qigong/skill.json"), "utf8"));
    expect(kept).toMatchObject({ schema: "alta.skill/0.1", slug: "qigong", current: 1, revisions: [{ n: 1, flow: "learn-topic", run: run.id }] });
    for (const f of ["SKILL.md", "skill.json", "references/yang-root-of-qigong.md"]) expect(existsSync(join(skills, "qigong/revisions/1", f)), f).toBe(true);
    const topic = JSON.parse(readFileSync(join(lib, "topics/qigong/topic.json"), "utf8"));
    expect(topic.books.map((b: any) => [b.id, b.basis])).toEqual([["lao-standing-like-a-tree", "text"], ["yang-root-of-qigong", "public"]]);
    expect(existsSync(join(lib, "topics/qigong/synthesis.md"))).toBe(true);
  });

  it("the same subject again, with a book the owner names and its file: the notes are kept, the skill is at revision 2", async () => {
    const copy = join(home, "My Third Book.txt");
    writeFileSync(copy, "A third book, short.\n");
    const run = engine.start({ folder: FLOW, inputs: { topic: "Qigong", books: "Third Book, Wu", copies: [copy] }, id: "20261214-qigong2" });
    await engine.idle(run.id);
    const now = engine.get(run.id);
    expect(now.error).toBeUndefined();
    expect(now.state).toBe("done");
    expect(now.steps.recall.note).toBe("2 books already noted, skill at revision 1");
    expect(now.steps.stock.note).toBe("1 files in the library's inbox");
    expect(existsSync(join(lib, "inbox/My Third Book.txt"))).toBe(true);
    expect(now.lists.list.map((i: any) => i.id)).toEqual(["wu-third-book"]);
    const shelf = JSON.parse(readFileSync(engine.file(run.id, "work/shelf/shelf.json"), "utf8"));
    expect(shelf).toMatchObject({ books: 3, added: 1 });
    expect(now.skills).toEqual([{ name: "skill", skill: "qigong", revision: 2 }]);
    expect(readFileSync(join(skills, "qigong/revisions/2/SKILL.md"), "utf8")).toContain("lao-standing-like-a-tree, yang-root-of-qigong, wu-third-book");
    expect(existsSync(join(skills, "qigong/revisions/1/SKILL.md"))).toBe(true);
    expect(JSON.parse(readFileSync(join(skills, "qigong/skill.json"), "utf8"))).toMatchObject({ current: 2, revisions: [{ n: 1 }, { n: 2 }] });
  });

  it("a skill with no name is not kept", async () => {
    const good = agent;
    const bad = async (id: string, text: string, ctx: any) => {
      if (ctx.input.step !== "build") return good(id, text, ctx);
      writeFileSync(join(ctx.input.writes.skill, "SKILL.md"), "# no front matter\n");
      return { ok: true, reply: '{"note":"skill"}' };
    };
    const { createLocalEngine } = await import("../server/flows/local.mjs" as any);
    const other = createLocalEngine({ agents: bad });
    const run = other.start({ folder: FLOW, inputs: { topic: "Tai chi", books: "Third Book, Wu" }, id: "20261214-taichi" });
    await other.idle(run.id);
    expect(other.get(run.id)).toMatchObject({ state: "failed", error: expect.stringMatching(/shelve: .*front matter that gives name and description/) });
    expect(existsSync(join(skills, "tai-chi"))).toBe(false);
  });
});
