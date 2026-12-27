// The flow `learn-topic` of the module library (modules/library/flows/learn-topic): from a subject to a skill kept in
// the library. Run on the local engine in a temporary home, with fake agents (no model is called) and a fake
// `alta-library` (no book is fetched): the list a step writes, one note per book, the loop back of a review, a book
// with no text, the skill's revisions.
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { checkFlow, type Flow } from "../core/flows/flow";
import { checkChart } from "../core/charts/chart";
import { chartAt } from "./helpers/charts";
import { saidEnOf } from "./helpers/said-en";

const MODULE = join(__dirname, "../modules/library");
const FLOW = join(MODULE, "flows/learn-topic");
const flow = JSON.parse(readFileSync(join(FLOW, "flow.json"), "utf8")) as Flow;
const chart = chartAt(join(MODULE, "chart.json"));

// `alta-library`, faked: `root` prints the library's folder; `get` finds the books named in $HOME/fake-books (one
// file per book id) and splits them into one chapter, and reports any other as on sale only.
const FAKE = `#!/bin/sh
root="$HOME/alta_system/library"
case "$1" in
  root) echo "$root" ;;
  get)
    slug=""; prev=""
    for a in "$@"; do [ "$prev" = "--slug" ] && slug=$a; prev=$a; done
    case "$2" in oa:https://example.org/*.pdf)
      mkdir -p "$root/books/$slug/chapters" "$root/_sources/$slug"
      echo "A free file." > "$root/books/$slug/chapters/01.txt"; printf '# free\\n\\nchapters: 1 · words: 3\\n' > "$root/books/$slug/chapters/INDEX.md"
      echo '{"channel":"open_access","licence":"public domain"}' > "$root/_sources/$slug/source.json"; echo "OK $slug"; echo END; exit 0 ;;
    esac
    if [ -f "$HOME/fake-books/$slug.txt" ]; then
      mkdir -p "$root/books/$slug/chapters" "$root/_sources/$slug"
      cp "$HOME/fake-books/$slug.txt" "$root/books/$slug/chapters/01.txt"
      printf '# %s: chapters\\n\\nSource format: txt · chapters: 1 · words: 9\\n\\n| # | Title | Cite as | File | Words | wc -w |\\n|---|---|---|---|---|---|\\n| 1 | Chapter 1 | 1 | 01.txt | 9 | 9 |\\n' "$slug" > "$root/books/$slug/chapters/INDEX.md"
      echo '{"channel":"inbox","licence":"user-supplied copy"}' > "$root/_sources/$slug/source.json"
      echo "CHOSEN inbox:$slug.txt | inbox | user-supplied copy | $slug -> $slug"; echo "OK $slug | 1 chapters | 9 words"; echo END
    else
      echo "NEEDS_PURCHASE store:$slug | $slug | 12 EUR"; echo "FAIL no downloadable copy"; exit 2
    fi ;;
  extract)
    slug=$4; mkdir -p "$root/books/$slug/chapters"
    cp "$2" "$root/books/$slug/chapters/01.txt"
    printf '# owned: chapters\\n\\nchapters: 1 · words: 5\\n' > "$root/books/$slug/chapters/INDEX.md"
    echo "OK $slug 1 chapters 5 words"; echo END ;;
  page)
    slug=$4
    case "$2" in *sharp*|*guide*) ;; *) echo "REASON the site answered 403"; echo END; exit 2 ;; esac
    mkdir -p "$root/books/$slug/chapters" "$root/_sources/$slug"
    echo "Be easy to find." > "$root/books/$slug/chapters/01.txt"; printf '# page\\n\\nchapters: 1 · words: 4\\n' > "$root/books/$slug/chapters/INDEX.md"
    echo "{\\"channel\\":\\"page\\",\\"asked\\":\\"$2\\",\\"licence\\":\\"public page\\",\\"missing\\":[{\\"url\\":\\"$2/two\\",\\"why\\":\\"refused\\"}]}" > "$root/_sources/$slug/source.json"; echo "OK $slug"; echo END ;;
  listen)
    slug=$4
    case "$2" in *private*) echo "REASON the page asks for an account"; echo END; exit 2 ;; esac
    mkdir -p "$root/books/$slug/chapters" "$root/_sources/$slug"
    echo "[0:00:00] Breathe slowly." > "$root/books/$slug/chapters/01.txt"
    printf '# talk: transcript\n\nchapters: 1 · words: 2\n' > "$root/books/$slug/chapters/INDEX.md"
    echo "{\\"channel\\":\\"listen\\",\\"origin\\":\\"$2\\"}" > "$root/_sources/$slug/source.json"
    echo "OK $slug | 1 parts | 2 words"; echo END ;;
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

// What the agent finds on a person: a book on sale only, an article, a video, one it cannot read, and what the flow refuses.
const PERSON = [
  { id: "yang-root-of-qigong", title: "The Root of Qigong", author: "Yang" },
  { id: "yang-on-the-breath", form: "article", url: "https://example.org/breath", title: "On the breath", author: "Yang", by: "person" },
  { id: "yang-long-talk", form: "video", url: "https://www.youtube.com/watch?v=talk", title: "The long talk", author: "Yang", by: "person" },
  { id: "yang-private-talk", form: "video", url: "https://www.youtube.com/watch?v=private", title: "A private talk", author: "Yang", by: "person" },
  { id: "study-of-the-breath", form: "article", url: "https://example.org/study", title: "A study", author: "Wu", by: "others" },
  { id: "a-show", form: "podcast", url: "https://example.org/show", title: "A show", author: "Yang" },
  { id: "inside", form: "article", url: "http://127.0.0.1/admin", title: "Not public" },
  { id: "elsewhere-talk", form: "video", url: "https://example.org/watch", title: "A talk behind a subscription", author: "Yang" },
];

describe("the names learn-topic gives", () => {
  it("two different titles never get the same name, whatever their alphabet or their length", async () => {
    const { slugOf } = await import(join(FLOW, "scripts/lib.mjs"));
    expect(slugOf("Méditation, by Joe Dispenza")).toBe("meditation-by-joe-dispenza");
    expect(slugOf("Meditation and emotions by Christophe André", 63)).toBe("meditation-and-emotions-by-christophe-andre");
    expect(slugOf("a long subject ".repeat(9), 63).length).toBeLessThanOrEqual(63);
    const titles = ["中医", "气功", "Йога", "Йога 2", "100M Offers", "200M Offers", "The complete guide to breathing well, part one", "The complete guide to breathing well, part two", "Yoga", "Yoga 瑜伽"];
    const names = titles.map(t => slugOf(t));
    expect(new Set(names).size).toBe(titles.length);
    for (const n of names) { expect(n).toMatch(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/); expect(n.length).toBeLessThanOrEqual(32); }
  });
});

// A list with an id that is too long, a free file with its licence, and files that may not be taken.
const FREE = [
  { id: "hopkins-scientific-advertising", title: "Scientific Advertising", author: "Hopkins", url: "https://example.org/hopkins.pdf", licence: "public domain" },
  { id: "sharp-mental-physical-availability", form: "article", url: "https://example.org/sharp", title: "Availability", author: "Sharp" },
  { id: "no-licence", title: "No licence", author: "A", url: "https://example.org/a.pdf" },
  { id: "not-a-file", title: "Not a file", author: "B", url: "https://example.org/b", licence: "public domain" },
];

describe("learn-topic on the local engine, with fake agents and a fake alta-library", () => {
  const home = mkdtempSync(join(tmpdir(), "alta-library-flow-"));
  const before = { HOME: process.env.HOME, ALTA_USER_HOME: process.env.ALTA_USER_HOME, ALTA_FLOWS_HOME: process.env.ALTA_FLOWS_HOME };
  const lib = join(home, "alta_system/library");
  const skills = join(home, ".local/share/alta/skills");
  let engine: any;
  const asked: string[] = [];
  let reviews = 0;
  let broken = "";   // a source whose reading fails for good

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
      const person = /- person: ([^\n]+)/.exec(text)?.[1];
      put("found", "sources.json", JSON.stringify({ items: known.topic === "Free books" ? FREE : known.folder.length ? known.folder.filter((f: string) => /breath/.test(f)).map((f: string) => ({ id: "own-breath", title: "On breath", copy: f })).concat({ id: "elsewhere", title: "Elsewhere", copy: "../secret.txt" }) : person ? PERSON : items.filter(i => !known.books.some((b: any) => b.id === i.id)) }));
      put("found", "list.md", "the list");
      return { ok: true, reply: '{"note":"books"}' };
    }
    if (step === "survey") { put("survey", "survey.md", `# ${item}\n\n## Sources\n- https://example.org/${item}`); return { ok: true, reply: '{"note":"1 sources"}' }; }
    if (step === "read") {
      const source = JSON.parse(readFileSync(join(reads.source, "source.json"), "utf8"));
      const basis = source.state === "text" ? "text" : source.state === "page" ? "page" : "public";
      if (item === broken) return { ok: true, reply: '{"refused":"this page is not about the subject"}' };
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
      put("skill", "SKILL.md", `---\nname: ${known.slug}\ndescription: Answer questions on qigong; source: the "books" read.\n---\n\n# Qigong\n\nFrom ${books.join(", ")}.\n`);
      put("skill", "skill.json", JSON.stringify({ name: known.slug, topic: known.topic, books: books.map(id => ({ id })) }));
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
    const run = engine.start({ folder: FLOW, inputs: { topic: "Qigong", unasked: "yes" }, id: "20261214-qigong" });
    await engine.idle(run.id);
    const now = engine.get(run.id);
    expect(now.error).toBeUndefined();
    expect(now.state).toBe("done");
    expect(now.lists.list.map((i: any) => i.id)).toEqual(["lao-standing-like-a-tree", "yang-root-of-qigong"]);
    expect(now.steps.stock.state).toBe("skipped");
    expect(saidEnOf(now.steps["acquire@lao-standing-like-a-tree"].note)).toBe("1 chapters, 9 words");
    expect(saidEnOf(now.steps["acquire@yang-root-of-qigong"].note)).toBe("no text: on sale only");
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
    // A colon in a plain description is no YAML text: the skill is kept with it between quotes.
    expect(readFileSync(join(skills, "qigong/revisions/1/SKILL.md"), "utf8")).toContain('---\nname: qigong\ndescription: "Answer questions on qigong; source: the \\"books\\" read."\n---\n\n# Qigong');
    const topic = JSON.parse(readFileSync(join(lib, "topics/qigong/topic.json"), "utf8"));
    expect(topic.books.map((b: any) => [b.id, b.basis])).toEqual([["lao-standing-like-a-tree", "text"], ["yang-root-of-qigong", "public"]]);
    expect(existsSync(join(lib, "topics/qigong/synthesis.md"))).toBe(true);
  });

  it("the same subject again, with a book the owner names and its file: the notes are kept, the skill is at revision 2", async () => {
    const copy = join(home, "My Third Book.txt");
    writeFileSync(copy, "A third book, short.\n");
    const run = engine.start({ folder: FLOW, inputs: { topic: "Qigong", books: "Third Book, Wu", copies: [copy], unasked: "yes" }, id: "20261214-qigong2" });
    await engine.idle(run.id);
    const now = engine.get(run.id);
    expect(now.error).toBeUndefined();
    expect(now.state).toBe("done");
    expect(saidEnOf(now.steps.recall.note)).toBe("2 books already noted, skill at revision 1");
    expect(saidEnOf(now.steps.stock.note)).toBe("1 files in the library's inbox");
    expect(existsSync(join(lib, "inbox/My Third Book.txt"))).toBe(true);
    expect(now.lists.list.map((i: any) => i.id)).toEqual(["wu-third-book"]);
    const shelf = JSON.parse(readFileSync(engine.file(run.id, "work/shelf/shelf.json"), "utf8"));
    expect(shelf).toMatchObject({ books: 3, added: 1 });
    expect(now.skills).toEqual([{ name: "skill", skill: "qigong", revision: 2 }]);
    expect(readFileSync(join(skills, "qigong/revisions/2/SKILL.md"), "utf8")).toContain("lao-standing-like-a-tree, yang-root-of-qigong, wu-third-book");
    expect(existsSync(join(skills, "qigong/revisions/1/SKILL.md"))).toBe(true);
    expect(JSON.parse(readFileSync(join(skills, "qigong/skill.json"), "utf8"))).toMatchObject({ current: 2, revisions: [{ n: 1 }, { n: 2 }] });
  });

  it("a person: the kinds chosen, the list shown first, one source left out, one that fails, and the skill all the same", async () => {
    broken = "study-of-the-breath";
    const run = engine.start({ folder: FLOW, inputs: { topic: "Qigong by Yang", person: "Yang", sources: ["articles", "books", "videos"] }, id: "20261224-person" });
    await engine.idle(run.id);
    let now = engine.get(run.id);
    expect(now.error).toBeUndefined();
    expect(now.state).toBe("asking");
    expect(saidEnOf(now.steps.offer.note)).toBe("5 sources, 3 left out");
    const offered = JSON.parse(readFileSync(engine.file(run.id, "work/offered/sources.json"), "utf8"));
    expect(offered.left.map((l: any) => [l.id, l.why])).toEqual([["a-show", "a kind of source not chosen"], ["inside", "no public https address"], ["elsewhere-talk", "a video that is not on YouTube"]]);
    const { prepareAnswer } = await import("../server/flows/execute.mjs" as any);
    await engine.answer(run.id, "choose", prepareAnswer({ flow, run: now, key: "choose", dir: engine.file(run.id, "."), by: "owner", answer: { picked: ["yang-on-the-breath", "yang-long-talk", "yang-private-talk", "study-of-the-breath"] } }));
    await engine.idle(run.id);
    now = engine.get(run.id);
    expect(now.state).toBe("done");
    expect(now.lists.list.map((i: any) => i.id)).toEqual(["yang-on-the-breath", "yang-long-talk", "yang-private-talk", "study-of-the-breath"]);
    expect(saidEnOf(now.steps["acquire@yang-on-the-breath"].note)).toBe("a page of example.org, by summary: the site answered 403");
    expect(saidEnOf(now.steps["acquire@yang-private-talk"].note)).toBe("no text: the page asks for an account");
    expect(now.steps["read@study-of-the-breath"].state).toBe("failed");
    const topic = JSON.parse(readFileSync(join(lib, "topics/qigong-by-yang/topic.json"), "utf8"));
    expect(topic.books.map((b: any) => [b.id, b.basis])).toEqual([["yang-on-the-breath", "page"], ["yang-long-talk", "text"], ["yang-private-talk", "public"]]);
    const shelf = JSON.parse(readFileSync(engine.file(run.id, "work/shelf/shelf.json"), "utf8"));
    expect(shelf).toMatchObject({ books: 3, added: 3, left: [{ id: "study-of-the-breath" }] });
    expect(now.steps.shelve.note.en).toContain("1 not read");
    expect(now.skills).toEqual([{ name: "skill", skill: "qigong-by-yang", revision: 1 }]);
    broken = "";
  });

  it("the kinds of source chosen are used again the next time", async () => {
    const run = engine.start({ folder: FLOW, inputs: { topic: "Breath", person: "Yang", unasked: "yes" }, id: "20261224-again" });
    await engine.idle(run.id);
    expect(engine.get(run.id).state).toBe("done");
    expect(JSON.parse(readFileSync(engine.file(run.id, "work/known/known.json"), "utf8")).sources).toEqual(["articles", "books", "videos"]);
  });

  it("the kinds are remembered on a machine whose library does not exist yet", async () => {
    const own = process.env.ALTA_USER_HOME;
    process.env.HOME = process.env.ALTA_USER_HOME = mkdtempSync(join(home, "new-"));
    mkdirSync(join(process.env.HOME, ".local/bin"), { recursive: true });
    writeFileSync(join(process.env.HOME, ".local/bin/alta-library"), FAKE, { mode: 0o755 });
    try {
      const run = engine.start({ folder: FLOW, inputs: { topic: "First", person: "Yang", sources: ["articles"] }, id: "20261224-first" });
      await engine.idle(run.id);
      expect(engine.get(run.id).steps.recall.error).toBeUndefined();
    } finally { process.env.HOME = process.env.ALTA_USER_HOME = own; }
  });

  it("the owner's books: a folder read where it is, only what serves the subject, and a file sent with the run", async () => {
    const own = join(home, "My books"), sent = join(home, "sent-book.txt");
    mkdirSync(join(own, "health"), { recursive: true });
    writeFileSync(join(own, "health/breath.txt"), "Breathe low and slow.\n");
    writeFileSync(join(own, "taxes.pdf"), "%PDF");
    writeFileSync(join(own, "old.mobi"), "x");
    writeFileSync(join(home, "secret.txt"), "not in the folder");
    writeFileSync(sent, "A book sent.\n");
    symlinkSync(join(home, "secret.txt"), join(own, "breath-link.txt"));
    const run = engine.start({ folder: FLOW, inputs: { topic: "Own books", folder: own, copies: [sent], sources: ["articles"], unasked: "yes" }, id: "20261224-own" });
    await engine.idle(run.id);
    const now = engine.get(run.id);
    expect(now.error).toBeUndefined();
    expect(JSON.parse(readFileSync(engine.file(run.id, "work/known/known.json"), "utf8")).folder).toEqual(["health/breath.txt", "taxes.pdf"]);
    const offered = JSON.parse(readFileSync(engine.file(run.id, "work/offered/sources.json"), "utf8"));
    expect(offered.sources.map((s: any) => [s.id, s.copy])).toEqual([["own-breath", { from: "folder", name: "health/breath.txt" }], ["sent-book", { from: "inbox", name: "sent-book.txt" }]]);
    expect(offered.left.map((l: any) => [l.title, l.why])).toEqual([["Elsewhere", "no such file among the owner's books"], ["old.mobi", "a format that is not read (mobi)"]]);
    expect(saidEnOf(now.steps["acquire@own-breath"].note)).toBe("1 chapters, 5 words");
    expect(readFileSync(engine.file(run.id, "work/source@own-breath/chapters/01.txt"), "utf8")).toBe("Breathe low and slow.\n");
    expect(readdirSync(own).sort()).toEqual(["breath-link.txt", "health", "old.mobi", "taxes.pdf"]);
    expect(now.state).toBe("done");
  });

  it("every file sent is read or named with the reason, even when two names look the same", async () => {
    const at = (dir: string, name: string, body: string) => { mkdirSync(join(home, dir), { recursive: true }); writeFileSync(join(home, dir, name), body); return join(home, dir, name); };
    const long = "The complete guide to breathing well, ";
    const copies = [at("sent", "中医.txt", "One.\n"), at("sent", "气功.txt", "Two.\n"), at("sent", `${long}part one.txt`, "Three.\n"), at("sent", `${long}part two.txt`, "Four.\n"),
      at("sent", "notes.txt", "Five.\n"), at("sent2", "notes.txt", "Six.\n"), at("sent", "中医.epub", "The same book")];
    const run = engine.start({ folder: FLOW, inputs: { topic: "中医", copies, sources: ["articles"], unasked: "yes" }, id: "20261224-names" });
    await engine.idle(run.id);
    const now = engine.get(run.id);
    expect(now.error).toBeUndefined();
    const offered = JSON.parse(readFileSync(engine.file(run.id, "work/offered/sources.json"), "utf8"));
    const sent = offered.sources.filter((s: any) => s.copy);
    const read = sent.map((s: any) => readFileSync(engine.file(run.id, `work/source@${s.id}/chapters/01.txt`), "utf8").trim());
    expect(read.sort()).toEqual(["Five.", "Four.", "One.", "Six.", "Three.", "Two."]);
    expect(offered.left.filter((l: any) => l.copy).map((l: any) => [l.copy, l.why])).toEqual([["中医.epub", "the same book in another format"]]);
    expect(now.state).toBe("done");
  });

  it("a source keeps its place when its id is too long, and a book is read from the free file the list gives", async () => {
    const run = engine.start({ folder: FLOW, inputs: { topic: "Free books", sources: ["books", "articles"], unasked: "yes" }, id: "20261224-free" });
    await engine.idle(run.id);
    const now = engine.get(run.id);
    expect(now.error).toBeUndefined();
    const offered = JSON.parse(readFileSync(engine.file(run.id, "work/offered/sources.json"), "utf8"));
    expect(offered.sources.map((s: any) => [s.title, s.url ?? ""])).toEqual([["Scientific Advertising", "https://example.org/hopkins.pdf"], ["Availability", "https://example.org/sharp"], ["No licence", ""], ["Not a file", "https://example.org/b"]]);
    expect(offered.sources[1].id).toMatch(/^sharp-mental-physical-ava[a-z]*-[0-9a-f]{6}$/);
    expect(offered.left).toEqual([]);
    expect(JSON.parse(readFileSync(engine.file(run.id, "work/source@hopkins-scientific-advertising/source.json"), "utf8"))).toMatchObject({ state: "text", licence: "public domain" });
    expect(JSON.parse(readFileSync(engine.file(run.id, `work/source@${offered.sources[1].id}/source.json`), "utf8"))).toMatchObject({ state: "text", words: 4, url: "https://example.org/sharp" });
    expect(saidEnOf(now.steps["acquire@not-a-file"].note)).toBe("no text: on sale only");
    expect(saidEnOf(now.steps["acquire@no-licence"].note)).toBe("no text: on sale only");
    expect(now.state).toBe("done");
  });

  it("two pages found under one name are each read from their own address, and a part not read is said", () => {
    const home = mkdtempSync(join(tmpdir(), "library-acquire-")), root = join(home, "alta_system/library");
    mkdirSync(join(home, ".local/bin"), { recursive: true });
    writeFileSync(join(home, ".local/bin/alta-library"), FAKE); chmodSync(join(home, ".local/bin/alta-library"), 0o755);
    const acquire = (n: number, url: string) => {
      const at = (d: string) => { const p = join(home, `run-${n}`, d); mkdirSync(p, { recursive: true }); return p; };
      writeFileSync(join(at("list"), "items.json"), JSON.stringify({ items: [{ id: "guide", form: "article", url, title: "Guide" }] }));
      writeFileSync(join(at("known"), "known.json"), '{"slug":"t"}');
      const r = spawnSync(process.execPath, [join(FLOW, "scripts/acquire.mjs")], { encoding: "utf8", env: { ...process.env, HOME: home }, input: JSON.stringify({ item: "guide", inputs: {}, reads: { list: at("list"), known: at("known") }, writes: { source: at("out") } }) });
      expect(r.status, r.stderr).toBe(0);
      return { note: JSON.parse(r.stdout.trim().split("\n").pop()!).note, source: JSON.parse(readFileSync(join(at("out"), "source.json"), "utf8")) };
    };
    const one = acquire(1, "https://one.example.org/guide");
    expect(saidEnOf(one.note)).toBe("1 chapters, 4 words, 1 part not read");
    expect(one.source.missing).toEqual([{ url: "https://one.example.org/guide/two", why: "refused" }]);
    expect(acquire(2, "https://two.example.org/guide").source.missing[0].url).toBe("https://two.example.org/guide/two");
    expect(acquire(3, "https://one.example.org/guide").source.missing[0].url).toBe("https://one.example.org/guide/two");
    expect(readdirSync(join(root, "books")).sort()).toEqual(["guide", expect.stringMatching(/^guide-[0-9a-f]{6}$/)]);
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
    const run = other.start({ folder: FLOW, inputs: { topic: "Tai chi", books: "Third Book, Wu", unasked: "yes" }, id: "20261214-taichi" });
    await other.idle(run.id);
    expect(other.get(run.id)).toMatchObject({ state: "failed", failedStep: "shelve", error: { en: expect.stringMatching(/front matter that gives name and description/), fr: expect.stringMatching(/en-tête qui donne name et description/) } });
    expect(existsSync(join(skills, "tai-chi"))).toBe(false);
  });
});
