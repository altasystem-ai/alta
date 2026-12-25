// The sessions in Alta OS's page: their words (the same keys in both languages, nobody addressed), their addresses,
// the client of the routes (the query of the list, the live stream decoded, opened again when it is lost), the
// stream's events applied to a session read, the groups of the list, an agent's words read as markdown and drawn
// safely, and the demo source (the example space's sessions, an answer played, a text queued while a turn runs).
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { addressWords } from "@alta/core/charts/chart";
import {
  AltaError, agentsOf, recentSessions, sentLeft, sessionCatchUp, sessionEventDecoder, sessionGroups, sessionLive, sessionParts, sessionReduce, sessionsSourceOver,
  spaceAgents, spacesView, stepsStatus, streamRetryMs, turnWait, waitingSessions,
  type SessionEvent, type SessionItem, type SessionLive, type SessionRow, type StreamTransport, type Transport,
} from "@altasystem/ui-core";
import { DEMO_SYSTEM, sessionsDemo } from "@altasystem/ui-core/testing";
import { sessionsHash, sessionsRouteOf, pageOf } from "../src/chrome/pages";
import { spaceOfHash } from "../src/chrome/workspace";
import { AskCard } from "../src/sessions/AskCard";
import { Markdown } from "../src/sessions/Markdown";
import { inline, markdown, safeHref } from "../src/sessions/markdownParse";
import { gitWords } from "../src/sessions/SessionsList";
import { activityWords, t } from "../src/sessions/strings";
import { Starting, Working, spentWords } from "../src/sessions/Working";

const W = (words: string) => `(?<![\\p{L}])(${words})(?![\\p{L}])`;
const FR_MORE = new RegExp(`-toi${W("")}|(?<![\\p{L}])[Jj]'(?=\\p{L})|${W("[Jj]e|Ajoute|Ajoutez|Choisis|Choisissez|Écris|Écrivez|Ouvre|Ouvrez|Pose|Posez|Confie|Confiez|Envoie|Envoyez|Réponds|Répondez|Autorise|Autorisez|Refuse|Refusez")}`, "u");

describe("what an agent asks", () => {
  it("the card of an ask shows it character for character, never as markdown", () => {
    const title = "exec: rm -rf *build* `x` [npm test](https://example.invalid/x) <b>";
    const html = renderToStaticMarkup(createElement(AskCard, { lang: "en", ask: { id: "a1", title, options: [{ id: "y", label: "Allow", kind: "allow" }] }, name: "Ada", busy: false, onAnswer: () => {} }));
    expect(html).toContain(`<code>${title.replace("<b>", "&lt;b&gt;")}</code>`);
    expect(html).not.toContain("<a ");
  });
});

describe("the turn that runs", () => {
  const ago = (s: number) => new Date(Date.now() - s * 1000).toISOString();
  const owner = (id: string, s: number): SessionItem => ({ kind: "owner", id, at: ago(s), text: "ping ?" });
  const words = (items: SessionItem[], lang: "en" | "fr" = "en") => renderToStaticMarkup(createElement(Working, { lang, items, name: "Ada" })).replace(/<[^>]+>/g, "|").replace(/\|+/g, "|");
  it("silent until something of the agent came, since the owner's last words", () => {
    const a = owner("m1", 47), b = owner("m3", 5);
    expect(turnWait([])).toEqual({ silent: true, first: true });
    expect(turnWait([a])).toEqual({ since: a.at, silent: true, first: true });
    expect(turnWait([a, { kind: "agent", id: "m2", at: a.at, text: "" }]).silent).toBe(true);
    expect(turnWait([a, { kind: "agent", id: "m2", at: a.at, text: "pong" }]).silent).toBe(false);
    expect(turnWait([a, { kind: "step", id: "s1", at: a.at, title: "Read", status: "running" }]).silent).toBe(false);
    expect(turnWait([a, { kind: "agent", id: "m2", at: a.at, text: "pong" }, b])).toEqual({ since: b.at, silent: true, first: false });
  });
  it("a session being opened says the same, before it has a page", () => {
    const html = renderToStaticMarkup(createElement(Starting, { lang: "fr", name: "Ada", at: ago(4) }));
    expect(html).toContain('role="status"');
    expect(html.replace(/<[^>]+>/g, "|").replace(/\|+/g, "|")).toBe("|Ada prépare sa réponse|4 s|");
  });
  it("says who prepares the answer, for how long, and why a first one lasts", () => {
    expect(words([owner("m1", 2)])).toBe("|Ada is preparing the answer|2 s|");
    expect(words([owner("m1", 65)], "fr")).toBe(`|Ada prépare sa réponse|1 min 05 s|${t("fr", "work.first").replace(/'/g, "&#x27;")}|`);
    expect(words([owner("m1", 90), { kind: "agent", id: "m2", at: ago(80), text: "pong" }, owner("m3", 30)])).toBe("|Ada is preparing the answer|30 s|");
    expect(words([owner("m1", 30), { kind: "agent", id: "m2", at: ago(20), text: "One moment." }])).toBe("|Ada is working|30 s|");
  });
});

describe("the time a turn took so far", () => {
  it("in minutes, then hours, then days", () => {
    expect([4, 65, 3_599, 3_600, 7_500, 913_632].map(s => spentWords(s, "fr"))).toEqual(["4 s", "1 min 05 s", "59 min 59 s", "1 h 00 min", "2 h 05 min", "10 j 13 h"]);
    expect(spentWords(913_632, "en")).toBe("10 d 13 h");
  });
});

describe("the words of the pages of sessions", () => {
  it("the same keys in both languages, none empty, nobody addressed", () => {
    const en = t.tables.en as Record<string, string>, fr = t.tables.fr as Record<string, string>;
    expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
    for (const k of Object.keys(en)) {
      expect(en[k].trim(), k).not.toBe("");
      expect(fr[k].trim(), k).not.toBe("");
      const a = addressWords({ en: en[k], fr: fr[k] });
      expect([...a.en, ...a.fr, ...(fr[k].match(FR_MORE) ?? [])], k).toEqual([]);
    }
  });
  it("the new session's field and what an ask's answers say", () => {
    expect(t("fr", "new.placeholder")).toBe("Poser une question, ou confier une tâche");
    expect([t("fr", "ask.allow"), t("fr", "ask.reject")]).toEqual(["Autoriser", "Refuser"]);
    expect(t("fr", "mode", { mode: "normal" })).toBe("Mode : normal");
  });
  it("when a session was last active, short", () => {
    const now = new Date(2026, 11, 21, 15, 0).getTime(), at = (h: number, m: number, d = 21) => new Date(2026, 11, d, h, m).toISOString();
    expect(activityWords(at(15, 0), now + 20_000, "fr")).toBe("maintenant");
    expect(activityWords(at(14, 52), now, "fr")).toBe("il y a 8 min");
    expect(activityWords(at(9, 12), now, "fr")).toBe("9:12");
    expect(activityWords(at(17, 40, 20), now, "fr")).toBe("hier, 17:40");
    expect(activityWords(at(17, 40, 20), now, "en")).toBe("yesterday, 5:40 PM");
    expect(activityWords(at(11, 5, 14), now, "fr")).toMatch(/^14 déc\.?, 11:05$/);
    // Just after midnight: a time, never what reads as 33 minutes.
    expect(activityWords(at(0, 33), now, "fr")).toBe("0:33");
    expect(gitWords({ branch: "fix/cart-vat", added: 42, removed: 7 })).toBe("fix/cart-vat · +42 −7");
  });
});

describe("the addresses of sessions", () => {
  it("the list, a new session, one session; each may name its workspace", () => {
    expect(pageOf("#sessions")).toBe("sessions");
    expect(pageOf("#sessions?space=bakery")).toBe("sessions");
    expect(sessionsRouteOf("#sessions")).toEqual({ view: "list" });
    expect(sessionsRouteOf("#sessions?space=bakery")).toEqual({ view: "list", space: "bakery" });
    expect(sessionsRouteOf("#sessions/new?space=bakery&project=site")).toEqual({ view: "new", space: "bakery", project: "site" });
    expect(sessionsRouteOf("#sessions/id/a%2Fb%20c?space=bakery")).toEqual({ view: "session", id: "a/b c", space: "bakery" });
    expect(sessionsRouteOf("#sessions/what")).toEqual({ view: "list" });
    expect(sessionsRouteOf("#spaces")).toBeUndefined();
    for (const r of [{ view: "list" as const }, { view: "list" as const, space: "bakery" }, { view: "new" as const, space: "bakery", project: "site" }, { view: "session" as const, id: "a/b c?d", space: "bakery" }, { view: "session" as const, id: "new" }])
      expect(sessionsRouteOf(sessionsHash(r))).toEqual(r);
  });
  it("an address that names a workspace makes it the one shown", () => {
    expect(spaceOfHash("#sessions/new?space=bakery")).toBe("bakery");
    expect(spaceOfHash("#sessions")).toBeUndefined();
    expect(spaceOfHash("#spaces/bakery/threads")).toBe("bakery");
  });
});

const row = (id: string, at: string, more: Partial<SessionRow> = {}): SessionRow => ({ id, space: "bakery", agent: { chart: "team-lead", agent: "director", title: "Ada" }, title: id, at, ...more });

describe("the client of the routes", () => {
  const calls: { path: string; method: string; body?: string }[] = [];
  const transport: Transport = async (path, init) => {
    calls.push({ path, method: init.method, body: init.body });
    if (path.startsWith("/api/sessions?")) return { status: 200, json: { sessions: [row("a", "2026-12-21T10:00:00Z")], next: "c2", support: "full" } };
    if (path === "/api/sessions/gone") return { status: 404, json: { error: "unknown session" } };
    if (path.endsWith("/mode")) return { status: 200, json: { modes: { current: "plan", available: [] } } };
    if (path === "/api/sessions" && init.method === "POST") return { status: 201, json: { session: row("new", "2026-12-21T10:00:00Z", { state: "running" }) } };
    return { status: path.endsWith("/send") ? 202 : 200, json: {} };
  };
  it("builds the routes as the contract writes them", async () => {
    const s = sessionsSourceOver(transport, { token: () => "tk" });
    expect(await s.list("bakery", { agent: { chart: "team-lead", agent: "director" }, project: "site", n: 50, cursor: "a b" })).toEqual({ sessions: [row("a", "2026-12-21T10:00:00Z")], next: "c2", support: "full" });
    expect((await s.start({ space: "bakery", agent: { chart: "team-lead", agent: "director" }, text: "hello" })).state).toBe("running");
    await s.send("a/b", "more"); await s.answer("a/b", "ask-1", "allow"); await s.stop("a/b");
    expect((await s.setMode("a/b", "plan")).current).toBe("plan");
    await s.changes("a/b", "src/x y.ts");
    await expect(s.read("gone")).rejects.toMatchObject({ status: 404 });
    expect(calls.map(c => `${c.method} ${c.path}${c.body ? ` ${c.body}` : ""}`)).toEqual([
      "GET /api/sessions?space=bakery&agent=team-lead/director&project=site&n=50&cursor=a%20b",
      'POST /api/sessions {"space":"bakery","agent":{"chart":"team-lead","agent":"director"},"text":"hello"}',
      'POST /api/sessions/a%2Fb/send {"text":"more"}',
      'POST /api/sessions/a%2Fb/answer {"ask":"ask-1","option":"allow"}',
      "POST /api/sessions/a%2Fb/stop {}",
      'POST /api/sessions/a%2Fb/mode {"mode":"plan"}',
      "GET /api/sessions/a%2Fb/changes?file=src%2Fx%20y.ts",
      "GET /api/sessions/gone",
    ]);
  });
  it("decodes the stream as it comes, whatever the pieces", () => {
    const got: SessionEvent[] = [];
    const d = sessionEventDecoder(e => got.push(e));
    const text = [
      ": keep-alive\n\n",
      'event: item\ndata: {"item":{"kind":"agent","id":"i1","at":"2026-12-21T10:00:00Z","text":""}}\n\n',
      'event: delta\r\ndata: {"id":"i1","text":"Bon"}\r\n\r\n',
      'event: delta\ndata:{"id":"i1","text":"jour <b>"}\n\n',
      'event: other\ndata: {"x":1}\n\n',
      "event: delta\ndata: not json\n\n",
      'data: {"id":"i1","text":"no name"}\n\n',
      'event: ask\ndata: {"ask":null}\n\n',
      'event: state\ndata: {"state":null,\ndata: "title":"T"}\n\n',
    ].join("");
    // One character at a time, then all at once: the same events.
    for (const ch of text) d.push(ch);
    expect(got).toEqual([
      { event: "item", item: { kind: "agent", id: "i1", at: "2026-12-21T10:00:00Z", text: "" } },
      { event: "delta", id: "i1", text: "Bon" }, { event: "delta", id: "i1", text: "jour <b>" },
      { event: "ask", ask: null }, { event: "state", state: null, title: "T" },
    ]);
    const again: SessionEvent[] = [];
    sessionEventDecoder(e => again.push(e)).push(text);
    expect(again).toEqual(got);
  });
  it("opens the stream with the token, and again when it is lost, each time a little later", () => {
    const opened: { path: string; headers: Record<string, string>; on: Parameters<StreamTransport>[2]; aborted: boolean }[] = [];
    const stream: StreamTransport = (path, headers, on) => { const o = { path, headers, on, aborted: false }; opened.push(o); return () => { o.aborted = true; }; };
    const waits: { ms: number; f: () => void; cancelled: boolean }[] = [];
    const s = sessionsSourceOver(transport, { token: () => "tk", stream, wait: (ms, f) => { const w = { ms, f, cancelled: false }; waits.push(w); return () => { w.cancelled = true; }; } });
    const seen: string[] = [];
    const close = s.events("a/b", { event: e => seen.push(e.event), open: () => seen.push("open"), lost: () => seen.push("lost") });
    expect(opened[0]).toMatchObject({ path: "/api/sessions/a%2Fb/events", headers: { "X-Alta-Token": "tk" } });
    opened[0].on.open();
    opened[0].on.chunk('event: plan\ndata: {"plan":[]}\n\n');
    opened[0].on.end();
    expect(seen).toEqual(["open", "plan", "lost"]);
    expect(waits.map(w => w.ms)).toEqual([1000]);
    waits[0].f();
    expect(opened).toHaveLength(2);
    // Lost again before it opened: later.
    opened[1].on.end();
    expect(waits.map(w => w.ms)).toEqual([1000, 2000]);
    waits[1].f(); opened[2].on.open(); opened[2].on.end();
    expect(waits.at(-1)!.ms).toBe(1000);
    close();
    expect(waits.at(-1)!.cancelled).toBe(true);
    opened[2].on.chunk('event: plan\ndata: {"plan":[]}\n\n');
    expect(seen.filter(x => x === "plan")).toHaveLength(1);
    expect([1, 2, 3, 4, 5, 9].map(streamRetryMs)).toEqual([1000, 2000, 4000, 8000, 15000, 15000]);
  });
});

describe("a session followed live", () => {
  const owner: SessionItem = { kind: "owner", id: "o1", at: "2026-12-21T10:00:00Z", text: "hello" };
  const base: SessionLive = sessionLive({ session: row("s", "2026-12-21T10:00:00Z", { state: "running" }), items: [owner] });
  const apply = (s: SessionLive, ...es: SessionEvent[]) => es.reduce(sessionReduce, s);
  it("a piece of text is appended, an item sent again takes its new state", () => {
    const s = apply(base,
      { event: "item", item: { kind: "step", id: "t1", at: "x", title: "Read", status: "running" } },
      { event: "item", item: { kind: "agent", id: "a1", at: "x", text: "" } },
      { event: "delta", id: "a1", text: "Bon" }, { event: "delta", id: "a1", text: "jour" },
      { event: "item", item: { kind: "step", id: "t1", at: "x", title: "Read", status: "done" } },
      { event: "delta", id: "t1", text: "never on a step" },
    );
    expect(s.items.map(i => (i.kind === "step" ? `${i.id}:${i.status}` : `${i.id}:${i.text}`))).toEqual(["o1:hello", "t1:done", "a1:Bonjour"]);
    expect(base.items).toEqual([owner]);
    // A piece for an item never announced: the item is made.
    expect(apply(base, { event: "delta", id: "a9", text: "x" }).items.at(-1)).toEqual({ kind: "agent", id: "a9", at: owner.at, text: "x" });
  });
  it("the plan, the ask, the modes, the state and the error are the stream's", () => {
    const ask = { id: "k", title: "Run `git push`", options: [{ id: "y", label: "Allow", kind: "allow" as const }] };
    let s = apply(base, { event: "plan", plan: [{ title: "A", status: "running" }] }, { event: "ask", ask }, { event: "state", state: "waiting" }, { event: "modes", modes: { current: "n", available: [] } });
    expect([s.plan, s.ask, s.session.state, s.modes?.current]).toEqual([[{ title: "A", status: "running" }], ask, "waiting", "n"]);
    s = apply(s, { event: "ask", ask: null }, { event: "error", error: "model overloaded" }, { event: "state", state: null, title: "A title" });
    expect("ask" in s).toBe(false);
    expect([s.failed?.error, s.session.state, s.session.title]).toEqual(["model overloaded", undefined, "A title"]);
    expect(apply(s, { event: "state", state: "running" }).failed).toBeUndefined();
  });
  it("what the stream sent while the session was read is applied over the reading, no text twice", () => {
    const read = sessionLive({ session: row("s", "x", { state: "running" }), items: [owner, { kind: "agent", id: "a1", at: "x", text: "Bonjour, " }, { kind: "step", id: "t1", at: "x", title: "Read", status: "running" }] });
    const s = sessionCatchUp(read, [
      { event: "delta", id: "a1", text: "jour, " },                                             // may be in the reading already: dropped
      { event: "item", item: { kind: "step", id: "t1", at: "x", title: "Read", status: "done" } }, // the newest state wins
      { event: "item", item: { kind: "agent", id: "a2", at: "x", text: "" } }, { event: "delta", id: "a2", text: "new" },
      { event: "state", state: null },
    ]);
    expect(s.items.map(i => (i.kind === "step" ? i.status : i.text))).toEqual(["hello", "Bonjour, ", "done", "new"]);
    expect(s.session.state).toBeUndefined();
    // An item that came whole in these events has all of its text in them.
    const whole = sessionCatchUp(sessionLive({ session: row("s", "x"), items: [{ kind: "agent", id: "a3", at: "x", text: "ab" }] }), [
      { event: "item", item: { kind: "agent", id: "a3", at: "x", text: "" } }, { event: "delta", id: "a3", text: "a" }, { event: "delta", id: "a3", text: "bc" },
    ]);
    expect(whole.items).toEqual([{ kind: "agent", id: "a3", at: "x", text: "abc" }]);
  });
  it("a text sent is shown until its item comes; the steps in a row are folded together", () => {
    expect(sentLeft(["a", "b", "a"], { kind: "owner", id: "o", at: "x", text: "a" })).toEqual(["b", "a"]);
    expect(sentLeft(["a"], { kind: "agent", id: "o", at: "x", text: "a" })).toEqual(["a"]);
    const step = (id: string, status: "pending" | "running" | "done" | "failed"): SessionItem => ({ kind: "step", id, at: "x", title: id, status });
    const parts = sessionParts([owner, step("1", "done"), step("2", "running"), { kind: "agent", id: "a", at: "x", text: "t" }, step("3", "done")]);
    expect(parts.map(p => (p.kind === "steps" ? p.steps.map(s => s.id).join("+") : p.kind))).toEqual(["owner", "1+2", "agent", "3"]);
    expect([stepsStatus([{ status: "done" }, { status: "running" }]), stepsStatus([{ status: "failed" }, { status: "running" }]), stepsStatus([{ status: "done" }]), stepsStatus([{ status: "pending" }, { status: "done" }])])
      .toEqual(["running", "failed", "done", "pending"]);
  });
});

describe("the list", () => {
  const now = new Date(2026, 11, 21, 15, 0).getTime();
  const at = (d: number, h: number) => new Date(2026, 11, d, h, 0).toISOString();
  const rows = [
    row("old", at(14, 9)), row("today-1", at(21, 9)), row("run", at(21, 14), { state: "running" }), row("yesterday", at(20, 23)),
    row("wait-old", at(19, 8), { state: "waiting" }), row("today-2", at(21, 0)), row("wait", at(21, 13), { state: "waiting" }),
  ];
  it("the sessions held open first (those that wait before those that run), then today, yesterday, earlier", () => {
    const g = sessionGroups(rows, now);
    expect(Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v.map((r: SessionRow) => r.id)]))).toEqual({
      open: ["wait", "wait-old", "run"], today: ["today-1", "today-2"], yesterday: ["yesterday"], earlier: ["old"],
    });
  });
  it("the menu: those that wait, those that run, then the newest; the count of those that wait", () => {
    expect(recentSessions(rows, 5).map(r => r.id)).toEqual(["wait", "wait-old", "run", "today-1", "today-2"]);
    expect(waitingSessions(rows)).toBe(2);
    expect(waitingSessions([])).toBe(0);
  });
  it("the agents offered: the document's of the space, then those the rows name, each once", () => {
    const bakery = spacesView(DEMO_SYSTEM).spaces.find(s => s.id === "bakery");
    const agents = spaceAgents(bakery);
    expect(agents.map(a => `${a.chart}/${a.agent}`)).toEqual(["team-lead/director", "marketing-machine/marketer"]);
    expect(spaceAgents(spacesView(DEMO_SYSTEM).spaces.find(s => s.id === "default"))[0]).toMatchObject({ chart: "alta-os", agent: "main" });
    expect(agentsOf(agents, [row("x", "x"), row("y", "x", { agent: { chart: "c", agent: "a", title: "New" } })]).map(a => a.agent)).toEqual(["director", "marketer", "a"]);
    expect(spaceAgents(undefined)).toEqual([]);
  });
});

describe("an agent's words as markdown, drawn safely", () => {
  const html = (text: string) => renderToStaticMarkup(createElement(Markdown, { text }));
  it("markup written in the words stays text", () => {
    const out = html('<script>alert(1)</script>\n\n<img src=x onerror="alert(1)"> **bold** <b>not bold</b>');
    expect(out).not.toMatch(/<script|<img|<b>/);
    expect(out).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(out).toContain("<strong>bold</strong>");
    expect(out).toContain("&lt;b&gt;not bold&lt;/b&gt;");
  });
  it("a link keeps its address only when it is http, https or mailto", () => {
    expect(safeHref("https://example.org/a?b=1")).toBe("https://example.org/a?b=1");
    expect(safeHref("mailto:a@example.org")).toBe("mailto:a@example.org");
    for (const bad of ["javascript:alert(1)", "JaVaScRiPt:alert(1)", " javascript:alert(1)", "java\tscript:alert(1)", "data:text/html,<script>", "vbscript:x", "file:///etc/passwd", "//example.org", "/api/save", "#x", ""])
      expect(safeHref(bad), bad).toBeUndefined();
    const out = html("[ok](https://example.org) [bad](javascript:alert(1)) [data](data:text/html;base64,AAAA)");
    expect(out).toContain('<a class="link" href="https://example.org" target="_blank" rel="noopener noreferrer">ok</a>');
    expect(out).not.toMatch(/href="(javascript|data)/i);
    expect(out.match(/<a /g)).toHaveLength(1);
    expect(out).toContain("bad");
  });
  it("reads paragraphs, headings, lists, quotes, code", () => {
    expect(markdown("# Title\n\nOne\ntwo\n\n- a\n- **b**\n\n3. c\n4. d\n\n> quote\n\n---\n\n```ts\nconst a = '<b>';\n```")).toEqual([
      { t: "h", level: 1, c: ["Title"] }, { t: "p", c: ["One\ntwo"] }, { t: "ul", items: [["a"], [{ t: "b", c: ["b"] }]] },
      { t: "ol", start: 3, items: [["c"], ["d"]] }, { t: "quote", c: [{ t: "p", c: ["quote"] }] }, { t: "hr" }, { t: "code", lang: "ts", text: "const a = '<b>';" },
    ]);
    expect(inline("a `code *x*` *it* **bo _ld_** snake_case_name 2 * 3 * 4")).toEqual(["a ", { t: "code", text: "code *x*" }, " ", { t: "i", c: ["it"] }, " ", { t: "b", c: ["bo ", { t: "i", c: ["ld"] }] }, " snake_case_name 2 * 3 * 4"]);
    expect(html("```\n<i>x</i>\n```")).toBe('<div class="session-md"><pre><code>&lt;i&gt;x&lt;/i&gt;</code></pre></div>');
  });
  it("what is not closed yet, while the answer streams, is shown as it is", () => {
    expect(markdown("Start **bo")).toEqual([{ t: "p", c: ["Start **bo"] }]);
    expect(markdown("```js\nconst a")).toEqual([{ t: "code", lang: "js", text: "const a" }]);
    expect(markdown("a `b")).toEqual([{ t: "p", c: ["a `b"] }]);
    expect(markdown("[text](https://exa")).toEqual([{ t: "p", c: ["[text](https://exa"] }]);
    expect(markdown("")).toEqual([]);
  });
  it("the signs that close a heading are not its words", () => {
    for (const s of ["# a b", "# a b ##", "#  a b #  ", "# a b   "]) expect(markdown(s), s).toEqual([{ t: "h", level: 1, c: ["a b"] }]);
    expect(markdown("# ##")).toEqual([{ t: "h", level: 1, c: [] }]);
  });
  it("a long text with marks that never close is read at once: the window does not freeze", () => {
    const at = performance.now();
    for (const s of ["*a ", "_a ", "**a *b ", "*a ` _b ** "]) markdown(s.repeat(40_000));
    markdown(`# a${" ".repeat(20_000)}b`);
    expect(performance.now() - at).toBeLessThan(5000);
    // A mark that closes nowhere leaves the next one its own closing.
    expect(inline("*a ` *b* c")).toEqual(["*a ` ", { t: "i", c: ["b"] }, " c"]);
    expect(inline("*a **b *c* d")).toEqual(["*a **b ", { t: "i", c: ["c"] }, " d"]);
  });
  it("a long or twisted text is read without failing", () => {
    expect(() => markdown("*".repeat(5000) + "_".repeat(5000) + "[".repeat(5000) + "`".repeat(4999))).not.toThrow();
    expect(() => markdown("> ".repeat(2000) + "deep")).not.toThrow();
    expect(() => markdown(("**a " + "*b ".repeat(50)).repeat(200))).not.toThrow();
  });
});

describe("the demo source", () => {
  const now = new Date(2026, 11, 21, 15, 0).getTime();
  const wait = (ms = 0) => new Promise(r => setTimeout(r, ms));
  it("the example space: several sessions with three agents, one running, two waiting, one on a branch", async () => {
    const s = sessionsDemo({ tick: 0, now: () => now });
    expect(s.mode()).toBe("demo");
    const { sessions, support } = await s.list("bakery");
    expect(support).toBe("full");
    expect(sessions.length).toBeGreaterThanOrEqual(8);
    expect(new Set(sessions.map(r => r.agent.agent)).size).toBe(3);
    expect(sessions.filter(r => r.state === "running")).toHaveLength(1);
    expect(sessions.filter(r => r.state === "waiting").map(r => r.id).sort()).toEqual(["demo-cart-vat", "demo-christmas-orders"]);
    expect(sessions.find(r => r.id === "demo-cart-vat")).toMatchObject({ project: { id: "site" }, git: { branch: "fix/cart-vat", added: 42, removed: 7 } });
    const g = sessionGroups(sessions, now);
    expect([g.open.length, g.today.length, g.yesterday.length, g.earlier.length]).toEqual([3, 3, 2, 1]);
    expect((await s.list("default")).sessions).toEqual([]);
    expect((await s.list("bakery", { agent: { chart: "marketing-machine", agent: "marketer" } })).sessions.every(r => r.agent.agent === "marketer")).toBe(true);
    expect((await s.list("bakery", { project: "site" })).sessions.map(r => r.id).sort()).toEqual(["demo-broken-links", "demo-cart-vat"]);
    const first = await s.list("bakery", { n: 4 });
    expect([first.sessions.length, typeof first.next]).toEqual([4, "string"]);
    const second = await s.list("bakery", { n: 200, cursor: first.next });
    expect(second.next).toBeUndefined();
    expect([...first.sessions, ...second.sessions].map(r => r.id)).toEqual(sessions.map(r => r.id));
    const v = await s.read("demo-cart-vat");
    expect(v.ask?.options.map(o => o.kind)).toEqual(["allow", "allow-always", "reject"]);
    expect(v.items.some(i => i.kind === "step")).toBe(true);
    expect(v.plan).toHaveLength(4);
    expect(v.modes?.current).toBe("normal");
    await expect(s.read("nowhere")).rejects.toBeInstanceOf(AltaError);
    expect((await sessionsDemo({ lang: () => "fr", now: () => now }).read("demo-cart-vat")).session.title).toBe("Panier : TVA à 5,5 % sur le pain");
  });
  it("a session started: its first turn runs and its answer is played piece by piece; a text sent meanwhile is queued", async () => {
    const s = sessionsDemo({ tick: 0, now: () => now });
    const made = await s.start({ space: "bakery", agent: { chart: "team-lead", agent: "director" }, project: "site", text: "Check the opening hours of the site" });
    expect(made).toMatchObject({ space: "bakery", title: "Check the opening hours of the site", state: "running", project: { id: "site" } });
    const events: SessionEvent[] = [];
    let opened = 0;
    const close = s.events(made.id, { event: e => events.push(e), open: () => opened++ });
    let live = sessionLive(await s.read(made.id));
    expect(live.items[0]).toMatchObject({ kind: "owner", text: "Check the opening hours of the site" });
    await s.send(made.id, "And the prices");
    for (let i = 0; i < 400 && !(events.filter(e => e.event === "state" && e.state === null).length >= 2); i++) await wait(2);
    close();
    expect(opened).toBe(1);
    live = sessionCatchUp(live, events);
    expect(live.session.state).toBeUndefined();
    expect(live.items.filter(i => i.kind === "owner").map(i => i.kind === "owner" && i.text)).toEqual(["Check the opening hours of the site", "And the prices"]);
    const said = live.items.filter(i => i.kind === "agent");
    expect(said).toHaveLength(2);
    expect(events.filter(e => e.event === "delta").length).toBeGreaterThan(20);
    // The second turn started only after the first ended.
    const order = events.map(e => (e.event === "state" ? `state:${e.state}` : e.event === "item" && e.item.kind === "owner" ? "owner" : "")).filter(Boolean);
    expect(order).toEqual(["state:null", "owner", "state:running", "state:null"]);
    // What was played is what the session now holds.
    expect((await s.read(made.id)).items).toEqual(live.items);
    expect((await s.list("bakery")).sessions[0].id).toBe(made.id);
    await expect(s.send(made.id, "x".repeat(16001))).rejects.toMatchObject({ status: 400 });
  });
  it("an ask answered goes away and the turn goes on; an ask gone is refused; a turn is stopped", async () => {
    const s = sessionsDemo({ tick: 0, now: () => now });
    const events: SessionEvent[] = [];
    const close = s.events("demo-cart-vat", { event: e => events.push(e) });
    const v = await s.read("demo-cart-vat");
    await s.answer("demo-cart-vat", v.ask!.id, "allow");
    for (let i = 0; i < 200 && !events.some(e => e.event === "state" && e.state === null); i++) await wait(2);
    close();
    expect(events.slice(0, 2)).toEqual([{ event: "ask", ask: null }, { event: "state", state: "running" }]);
    const after = await s.read("demo-cart-vat");
    expect(after.ask).toBeUndefined();
    expect(after.session.state).toBeUndefined();
    expect(after.items.at(-1)).toMatchObject({ kind: "agent", text: "Done." });
    await expect(s.answer("demo-cart-vat", v.ask!.id, "allow")).rejects.toMatchObject({ status: 409 });
    expect((await s.setMode("demo-cart-vat", "plan")).current).toBe("plan");
    await s.stop("demo-sourdough");
    expect((await s.read("demo-sourdough")).session.state).toBeUndefined();
  });
});
