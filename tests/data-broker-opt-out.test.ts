// The chart data-broker-opt-out (modules/data-broker-opt-out): Vera, who gets a person's details off the data brokers' sites. Its
// lint, its plan, the guard rails held outside the agent's words, and the scripts of its two flows run one after the other as
// the engine runs them, in a temporary home: an invented person, an invented list, a fake mail server, no network. The
// agent's answers are written by hand.
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { chartAt } from "./helpers/charts";

const { chartProblems } = await import("../core/charts/chart");
await import("../core/os/extension");
const { installPlan } = await import("../core/charts/plan");
const { checkFlow } = await import("../core/flows/flow");
const { readChartFolder } = await import("../packages/sdk/src/node");

const MODULE = join(import.meta.dirname, "../modules/data-broker-opt-out");
const chart = () => chartAt(join(MODULE, "chart.json"));
const flow = (id: string) => JSON.parse(readFileSync(join(MODULE, "flows", id, "flow.json"), "utf8"));
const FLOWS = ["removal", "removal-replies"];

describe("the chart", () => {
  it("passes alta lint --strict, and its flows too", () => {
    expect(chartProblems(chart(), { files: readChartFolder(MODULE), folder: "data-broker-opt-out" } as never).map(p => `${p.rule} ${p.msg}`)).toEqual([]);
    for (const id of FLOWS) {
      const dir = join(MODULE, "flows", id);
      const files = readdirSync(dir, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => join(e.parentPath, e.name).slice(dir.length + 1));
      expect(checkFlow(flow(id), { files, agents: ["privacy"] }), id).toEqual([]);
    }
  });
  it("its plan asks for the app password, then makes the agent and its flows", () => {
    const steps = installPlan(chart(), { values: { name: "Quillon Vanderwekken", city: "Springfield", region: "Illinois", email: "quillon@gmail.com" } } as never).install.steps as any[];
    expect(steps.some(s => s.run?.do === "flow.secret" && s.run.args.name === "REMOVAL_MAILBOX_PASSWORD")).toBe(true);
    const ids = steps.map(s => s.id);
    expect(ids.indexOf("part-agent-privacy")).toBeLessThan(ids.indexOf("part-flow-removal"));
  });
  it("the agent has no command and sends nothing; the password goes to two scripts only; nothing leaves before the yes", () => {
    const allow = chart().agents[0].permissions.tools.allow as string[];
    for (const t of ["shell.run", "channel.send", "agent.send", "secrets.use"]) expect(allow, t).not.toContain(t);
    for (const [id, step] of [["removal", "send"], ["removal-replies", "read"]]) {
      const f = flow(id), secret = f.services.filter((s: any) => s.secret).map((s: any) => s.id);
      expect(f.steps.filter((s: any) => secret.includes(s.service)).map((s: any) => [s.id, s.by])).toEqual([[step, "script"]]);
      expect(f.services.find((s: any) => s.id === "browser").limit).toEqual({ atOnce: 1 });
    }
    const steps = flow("removal").steps as any[], before = (id: string): string[] => (steps.find(s => s.id === id).after ?? []).flatMap((a: string) => [a, ...before(a)]);
    for (const id of ["send", "fill"]) expect(before(id)).toContain("agree");
  });
  it("the mail servers of the scripts are exactly the hosts the services name; both flows carry the same lib.py", () => {
    const lib = readFileSync(join(MODULE, "flows/removal/scripts/lib.py"), "utf8");
    expect(readFileSync(join(MODULE, "flows/removal-replies/scripts/lib.py"), "utf8")).toBe(lib);
    for (const [id, kind, service] of [["removal", "smtp", "mailbox"], ["removal-replies", "imap", "answers"]]) {
      const named = [...new Set([...lib.matchAll(new RegExp(`"${kind}": "([a-z0-9.]+)"`, "g"))].map(m => m[1]))].sort();
      expect(flow(id).services.find((s: any) => s.id === "mailbox").hosts.toSorted()).toEqual(named);
      expect(chart().external.services.find((s: any) => s.id === service).hosts.toSorted()).toEqual(named);
    }
  });
  it("carries the skill as its authors wrote it, with their licence", () => {
    const at = join(MODULE, "plugins/data-broker-opt-out");
    expect(readFileSync(join(at, "LICENSE"), "utf8")).toContain("Copyright (c) 2026 data-broker-opt-out contributors");
    expect(readdirSync(join(at, "skills/data-broker-opt-out/references"))).toHaveLength(10);
  });
});

// ---- The scripts ----

// In place of the network: the list, a mail server that keeps what it is sent, and a mailbox that refuses anything but reading.
const FAKES = `
import email, imaplib, io, json, os, smtplib, urllib.request
AT = os.path.dirname(__file__)
def load(name): return json.load(open(os.path.join(AT, name)))
class Page(io.BytesIO): pass
def urlopen(request, timeout=None):
    base = "https://raw.githubusercontent.com/cvs0/data-brokers-list/main/"
    assert request.full_url.startswith(base)
    return Page(load("list.json")[request.full_url[len(base):]].encode())
urllib.request.urlopen = urlopen
class Smtp:
    def __init__(self, host, port, timeout=None, context=None):
        assert (host, port) == ("smtp.gmail.com", 465) and context.check_hostname
    def login(self, user, password):
        if password != "aaaabbbb": raise smtplib.SMTPAuthenticationError(535, b"no")
    def send_message(self, m, sender, to):
        assert len(to) == 1 and m["To"] == to[0] and not m["Cc"] and not m["Bcc"]
        if to[0].startswith("gone@"): raise smtplib.SMTPRecipientsRefused({to[0]: (550, b"no")})
        if to[0].startswith("cut@"): raise smtplib.SMTPServerDisconnected("closed")
        with open(os.path.join(AT, "outbox.jsonl"), "a") as f: f.write(json.dumps({"to": to[0], "subject": m["Subject"], "id": m["Message-ID"], "re": m["In-Reply-To"], "text": m.get_content()}) + "\\n")
    def quit(self): pass
smtplib.SMTP_SSL = Smtp
class Imap:
    def __init__(self, host, port, ssl_context=None, timeout=None): assert (host, port) == ("imap.gmail.com", 993) and ssl_context.check_hostname
    def login(self, user, password):
        if password != "aaaabbbb": raise imaplib.IMAP4.error("no")
    capabilities = (b"IMAP4REV1 MOVE",)
    def list(self): return "OK", [b'(\\\\HasNoChildren) "/" "INBOX"', b'(\\\\All) "/" "[Gmail]/All Mail"', b'(\\\\Junk) "/" "[Gmail]/Spam"']
    def create(self, name): return "OK", [b""]
    def select(self, name, readonly=False):
        self.at, self.readonly = name, readonly
        return "OK", [b"1"]
    def uid(self, command, *args):
        mails = load("inbox.json") if "Spam" not in self.at else []
        if command == "SEARCH":
            if args[0] == "SINCE": return "OK", [b" ".join(str(n + 1).encode() for n in range(len(mails)))]
            return "OK", [b" ".join(str(n + 1).encode() for n, m in enumerate(mails) if args[2].strip('"') in m)]
        if command == "MOVE":
            assert self.at == "INBOX" and not self.readonly
            with open(os.path.join(AT, "moved.txt"), "a") as f: f.write(args[0].decode() + " " + args[1] + "\\n")
            return "OK", [b""]
        assert command == "FETCH" and self.readonly and "PEEK" in args[1], args
        out = []
        for u in (args[0] if isinstance(args[0], str) else args[0].decode()).split(","):
            raw = mails[int(u) - 1]
            out += [(b"1 (UID " + u.encode() + b" BODY[] {1}", (raw.split("\\r\\n\\r\\n")[0] + "\\r\\n\\r\\n" if "HEADER" in args[1] else raw).encode()), b")"]
        return "OK", out
    def logout(self): pass
imaplib.IMAP4_SSL = Imap
`;

type Broker = { id: string; name?: string; category?: string; url?: string; domain?: string; mails?: string[]; path?: "email" | "form" | null; blocker?: string; lookup?: boolean; country?: string; byHand?: boolean; dead?: boolean };
const broker = (b: Broker) => ({
  id: b.id, name: b.name ?? b.id, category: b.category ?? "people-search", domain: b.domain ?? `${b.id}.test`, liveness: b.dead ? "dead" : "alive",
  removal: { url: b.url ?? `https://www.${b.domain ?? `${b.id}.test`}/optout` }, location: { country: b.country ?? "US" }, legal: { automation_prohibited: b.byHand ?? null },
  search: { available: !!b.lookup, page_url: b.lookup ? `https://${b.id}.test/` : null },
  automation: { usable_emails: b.mails ?? [], removal_path: b.path ?? null, removal_blocker: b.blocker ?? null, search_fields: b.lookup ? ["first_name", "last_name"] : [] },
});
const json = (p: string) => JSON.parse(readFileSync(p, "utf8"));

function world(list: Broker[], more: Record<string, string> = {}) {
  const home = realpathSync(mkdtempSync(join(tmpdir(), "alta-removal-")));
  const put = (path: string, data: string) => { mkdirSync(dirname(join(home, path)), { recursive: true }); writeFileSync(join(home, path), data); return join(home, path); };
  const answers = { name: "Quillon Vanderwekken", city: "Springfield", region: "Illinois", country: "us", email: "quillon@gmail.com", scope: "all", credit: "false", tidy: "false", folder: "~/Data removal", ...more };
  chmodSync(put(".local/bin/alta-hook", `#!/bin/sh\ncase "$1 $2 $3" in\n${Object.entries(answers).map(([k, v]) => `"param data-broker-opt-out ${k}") echo '${v}';;`).join("\n")}\nesac\n`), 0o755);
  put("py/sitecustomize.py", FAKES);
  put("py/inbox.json", "[]");
  const setList = (l: Broker[], said = l.length) => put("py/list.json", JSON.stringify({
    "data/v4/brokers.json": JSON.stringify({ broker_count: said, brokers: Object.fromEntries(l.map(b => [b.id, broker(b)])) }),
    "README.md": "# x\n\n## Start here\n\n| Broker | URL |\n| --- | --- |\n| Major | https://www.major.test/optout |\n\n## Catalog\n",
  }));
  setList(list);
  let n = 0;
  /** One run of a flow: each step leaves its folder where the next ones read it. */
  const start = (id: string) => {
    const dir = join(home, "runs", `${id}-${++n}`), work = (name: string) => join(dir, "work", name);
    const state = (s: string) => put(join(dir.slice(home.length + 1), "run.json"), JSON.stringify({ flow: { id }, state: s }));
    state("running");
    const step = (script: string, reads: string[], writes: string, o: { env?: Record<string, string>; comments?: unknown[] } = {}) => {
      const read = (name: string) => {
        const each = existsSync(join(dir, "work")) ? readdirSync(join(dir, "work")).filter(d => d.startsWith(`${name}@`)) : [];
        return each.length ? Object.fromEntries(each.map(d => [d.split("@")[1], work(d)])) : existsSync(work(name)) ? work(name) : {};
      };
      const r = spawnSync("python3", [join(MODULE, "flows", id, "scripts", script)], { encoding: "utf8", cwd: home,
        input: JSON.stringify({ dir, reads: Object.fromEntries(reads.map(x => [x, read(x)])), writes: { [writes.split("@")[0]]: work(writes) }, comments: o.comments }),
        env: { PATH: process.env.PATH, HOME: home, LANG: "C.UTF-8", PYTHONPATH: join(home, "py"), PYTHONDONTWRITEBYTECODE: "", ...o.env } });
      return { code: r.status, last: JSON.parse(r.stdout.trim().split("\n").pop() || "{}"), err: r.stderr };
    };
    const agent = (name: string, item: string, file: string, value: unknown) => { mkdirSync(work(`${name}@${item}`), { recursive: true }); writeFileSync(join(work(`${name}@${item}`), file), JSON.stringify(value)); };
    return { dir, work, step, agent, state };
  };
  const tracker = () => json(join(home, "Data removal/.tracker.json"));
  const change = (id: string, v: object) => { const t = tracker(); Object.assign(t.sites[id], v); put("Data removal/.tracker.json", JSON.stringify(t)); };
  const status = () => Object.fromEntries(Object.entries(tracker().sites as Record<string, any>).map(([k, s]) => [k, s.status]));
  const outbox = () => (existsSync(join(home, "py/outbox.jsonl")) ? readFileSync(join(home, "py/outbox.jsonl"), "utf8").trim().split("\n").map(l => JSON.parse(l)) : []);
  return { home, put, start, tracker, change, status, outbox, setList };
}
const ok = (r: { code: number | null; last: any; err: string }) => { expect(r.code, r.err + JSON.stringify(r.last)).toBe(0); return r.last.note.en as string; };
const KEY = { env: { REMOVAL_MAILBOX_PASSWORD: "aaaa bbbb" } };
type World = ReturnType<typeof world>;
/** The run of `removal` up to the batch laid out; `request` gives the agent's answer for each site opened. */
function prepare(w: World, request: Record<string, object> = {}, pages: object[] = []) {
  const run = w.start("removal");
  ok(run.step("load.py", [], "sites"));
  for (const x of json(join(run.work("sites"), "items.json")).items) run.agent("seen", x.id, "seen.json", { pages });
  ok(run.step("plan.py", ["sites", "seen"], "plan"));
  for (const x of json(join(run.work("plan"), "items.json")).items) if (request[x.id]) run.agent("request", x.id, "request.json", request[x.id]);
  ok(run.step("gather.py", ["plan", "request"], "batch"));
  const lay = (comments: unknown[] = []) => ok(run.step("lay.py", ["batch"], "requests@batch", { comments }));
  const asked = json(join(run.work("batch"), "items.json")).items.length === 1;
  if (asked) lay(); else run.state("done");
  return { ...run, lay, asked, text: () => readFileSync(join(run.work("requests@batch"), "requests.md"), "utf8") };
}
function agree(run: ReturnType<typeof prepare>, result: Record<string, object> = {}) {
  ok(run.step("split.py", ["requests"], "go"));
  const sent = run.step("send.py", ["go"], "sent", KEY);
  for (const [k, r] of Object.entries(result)) run.agent("result", k, "result.json", r);
  ok(run.step("record.py", ["go", "result"], "report"));
  run.state("done");
  return sent;
}

describe("removal: the batch of the day", () => {
  const list: Broker[] = [
    { id: "major", lookup: true, mails: ["privacy@major.test"] }, { id: "major-two", url: "https://www.major.test/optout" },
    { id: "mailer", category: "marketing", path: "email", mails: ["sales@mailer.test", "privacy@mailer.test"] },
    { id: "wrong", category: "marketing", path: "email", mails: ["privacy@another-company.test"] },
    { id: "rules", lookup: true, byHand: true, mails: ["optout@rules.test"] }, { id: "rules-hand", byHand: true, path: "form" },
    { id: "check", blocker: "captcha_form" }, { id: "credit", category: "credit-financial", path: "form" }, { id: "gone", dead: true },
    { id: "norge", country: "NO", lookup: true }, { id: "tx", name: "Texas Arrests" }, { id: "il", name: "Illinois Arrests" },
    { id: "drop", url: "https://www.donotcall.gov/", path: "email", mails: ["info@donotcall.gov"], domain: "donotcall.gov" },
  ];
  const form = { found: "listed", listing: "https://major.test/p/1", shows: ["name", "address", "12 Elm Street"], route: "form", page: "https://major.test/optout", fields: [{ field: "Email", give: "email" }, { field: "Record", give: "listing" }], choose: "Remove" };
  it("chooses who is opened, who is written to, what is left to the owner and what is left out; sends what was read, after the yes", () => {
    const w = world(list);
    const run = prepare(w, { major: form });
    expect(json(join(run.work("plan"), "items.json")).items.map((x: any) => x.id)).toEqual(["major", "il", "wrong"]);
    expect(w.status()).toMatchObject({ "major-two": "covered", "rules-hand": "you", check: "you", drop: "you", credit: "aside", gone: "aside", norge: "aside", tx: "aside" });
    expect(run.text()).toContain("privacy@mailer.test");
    expect(run.text()).toContain("optout@rules.test");
    expect(run.text()).toContain("Record: https://major.test/p/1");
    expect(w.outbox()).toEqual([]);
    ok(agree(run, { major: { state: "email", said: "Check your inbox", page: "https://major.test/optout" } }));
    expect(w.outbox().map(m => m.to).sort()).toEqual(["optout@rules.test", "privacy@mailer.test"]);
    for (const line of w.outbox()[0].text.trim().split("\n")) expect(run.text()).toContain(line);
    expect(w.status()).toMatchObject({ major: "email", mailer: "sent", rules: "sent" });
    // The tracker keeps the kinds of details a site shows, never the details.
    expect(w.tracker().sites.major.shows).toEqual(["name", "address"]);
    expect(readFileSync(join(w.home, "Data removal/tracker.csv"), "utf8")).not.toContain("Elm Street");
    // Run again, the step writes to nobody twice.
    ok(run.step("send.py", ["go"], "sent", KEY));
    expect(w.outbox()).toHaveLength(2);
    expect(existsSync(join(MODULE, "flows/removal/scripts/__pycache__"))).toBe(false);
  });
  it("a no names the sites to leave out, for good; a no that names none leaves out all of them", () => {
    const w = world(list);
    const run = prepare(w, { major: form });
    run.lay([{ round: 1, text: "sans MAILER" }]);
    expect(run.text()).not.toContain("privacy@mailer.test");
    ok(agree(run, {}));
    expect(w.outbox().map(m => m.to)).toEqual(["optout@rules.test"]);
    expect(w.status().mailer).toBe("aside");
    prepare(w);
    expect(w.status().mailer).toBe("aside");
    const all = prepare(world(list), { major: form });
    all.lay([{ round: 1, text: "not today" }]);
    ok(agree(all));
    expect(json(join(all.work("go"), "mails.json")).mails).toEqual([]);
  });
  it("what the agent says is held to the site: another host, another address, another detail and a doubt never become a request", () => {
    const ids = ["a", "b", "c", "d", "e", "f"];
    const w = world(ids.map(id => ({ id, lookup: true })));
    const run = prepare(w, {
      a: { ...form, listing: "https://a.test/p", page: "https://evil.test/form" }, b: { found: "nosearch", route: "email", email: "x@evil.test" },
      c: { found: "nosearch", route: "form", page: "https://c.test/o", fields: [{ field: "SSN", give: "ssn" }] },
      d: { ...form, found: "possible", listing: "https://d.test/p" }, e: { found: "none" },
    });
    expect(run.asked).toBe(false);
    expect(w.status()).toEqual({ a: "todo", b: "you", c: "you", d: "you", e: "none", f: "todo" });
    ok(run.step("split.py", ["requests"], "go"));
    expect(json(join(run.work("go"), "items.json")).items).toEqual([]);
  });
  it("while a batch waits for its yes nothing new is prepared; a form that does not work becomes an email", () => {
    const w = world([{ id: "major", lookup: true, mails: ["privacy@major.test"] }]);
    const run = prepare(w, { major: form });
    const second = w.start("removal");
    expect(ok(second.step("load.py", [], "sites"))).toMatch(/still waits/);
    expect(ok(second.step("plan.py", ["sites", "seen"], "plan"))).toMatch(/Nothing new/);
    second.state("done");
    ok(agree(run, { major: { state: "broken" } }));
    const next = prepare(w);
    expect(next.text()).toContain("I could not complete your opt-out form at https://www.major.test/optout");
  });
  it("a site the search of the web names comes first, even in a part of the list left out", () => {
    const w = world([...list, { id: "ads", category: "marketing", lookup: true }], { scope: "people" });
    prepare(w, {}, [{ url: "https://ads.test/p/1", match: "listed", shows: ["phone"] }, { url: "https://unknown.test/", match: "listed" }]);
    expect(w.tracker().sites.ads).toMatchObject({ priority: 1, found: "listed", listing: "https://ads.test/p/1" });
  });
  it("an email the server cut off on is not written twice, and is said to be uncertain; the next ones leave", () => {
    const w = world([{ id: "cutco", path: "email", mails: ["cut@cutco.test"] }, { id: "mailco", path: "email", mails: ["privacy@mailco.test"] }]);
    const sent = agree(prepare(w));
    expect(sent.last.note.en).toBe("1 email(s) sent, 1 not certain");
    expect(w.status()).toEqual({ cutco: "sent", mailco: "sent" });
    const report = readFileSync(join(w.home, "Data removal/report.md"), "utf8");
    expect(report.split("# Emails that may not have left")[1]).toContain("- cutco");
    expect(report.split("# Emails that may not have left")[1]).not.toContain("- mailco");
    expect(prepare(w).asked).toBe(false);
  });
  it("a list cut short is refused; a ticked line is taken; a reminder goes once, after 45 days, in the same thread", () => {
    const w = world(list);
    ok(agree(prepare(w)));
    const id = w.tracker().sites.mailer.messageId;
    w.change("mailer", { sent: "2026-01-05T08:00:00+00:00" });
    const report = join(w.home, "Data removal/report.md");
    writeFileSync(report, readFileSync(report, "utf8").replace(/^- \[ \] (check:)/m, "- [x] $1"));
    const run = prepare(w);
    expect(w.status().check).toBe("sent");
    expect(run.text()).toContain("I sent the request below on 2026-01-05");
    ok(agree(run));
    expect(w.outbox().at(-1)).toMatchObject({ to: "privacy@mailer.test", re: id, subject: "Re: Privacy request: opt out and delete my personal information" });
    expect(prepare(w).asked).toBe(false);
    w.setList(list, 900);
    const cut = w.start("removal").step("load.py", [], "sites");
    expect([cut.code, cut.last.error.en]).toEqual([1, "The list of data brokers is incomplete: 13 of 900."]);
  });
  it("an address that refuses is not written to again; a wrong password is said", () => {
    const w = world([{ id: "x", category: "marketing", path: "email", mails: ["gone@x.test"] }]);
    ok(agree(prepare(w)));
    expect(w.tracker().sites.x).toMatchObject({ status: "todo", noMail: true });
    const v = world([{ id: "x", category: "marketing", path: "email", mails: ["privacy@x.test"] }]);
    const run = prepare(v);
    ok(run.step("split.py", ["requests"], "go"));
    expect(run.step("send.py", ["go"], "sent", { env: { REMOVAL_MAILBOX_PASSWORD: "no" } }).last.error.en).toMatch(/refused the address or its app password/);
  });
});

describe("replies: the answers in the mailbox", () => {
  const later = (minutes: number) => new Date(Date.now() + minutes * 60_000).toUTCString().replace("GMT", "+0000");
  const mail = (o: { from: string; subject: string; text: string; id: string; re?: string; at?: string }) =>
    `From: ${o.from}\r\nSubject: ${o.subject}\r\nDate: ${o.at ?? later(1)}\r\nMessage-ID: <${o.id}>\r\n${o.re ? `In-Reply-To: ${o.re}\r\n` : ""}Content-Type: text/plain; charset=utf-8\r\n\r\n${o.text}`;
  const list: Broker[] = [{ id: "formco", name: "Form Company", path: "form" }, { id: "mailco", name: "Mail Company", category: "marketing", path: "email", mails: ["privacy@mailco.test"] },
    { id: "bounceco", name: "Bounce Company", category: "marketing", path: "email", mails: ["privacy@bounceco.test"] }];
  function asked(more = {}) {
    const w = world(list, more);
    ok(agree(prepare(w, { formco: { found: "nosearch", route: "form", page: "https://formco.test/o", fields: [{ field: "Email", give: "email" }] } }), { formco: { state: "email", said: "Check your inbox" } }));
    return w;
  }
  function read(w: World, results: Record<string, object>) {
    const run = w.start("removal-replies");
    ok(run.step("read.py", [], "mail", KEY));
    const messages = json(join(run.work("mail"), "mail.json")).messages as Record<string, any>;
    for (const [k, m] of Object.entries(messages)) if (results[m.site]) run.agent("result", k, "result.json", results[m.site]);
    ok(run.step("note.py", ["mail", "result"], "report"));
    run.state("done");
    return Object.values(messages);
  }
  it("keeps the messages about a request and the links of the company, notes the results, and reads nothing twice", () => {
    const w = asked({ tidy: "true" });
    const mailed = w.tracker().sites.mailco.messageId, bounced = w.tracker().sites.bounceco.messageId;
    w.put("py/inbox.json", JSON.stringify([
      mail({ id: "1@x", from: "Form Company <no-reply@formco.test>", subject: "Confirm your request", text: "Open https://formco.test/confirm?t=1 or https://evil.test/confirm or https://formco.test/unsubscribe" }),
      mail({ id: "2@x", from: "Help <help@desk.test>", subject: "Re: Privacy request", re: mailed, text: "Your records are deleted." }),
      mail({ id: "3@x", from: "My bank <a@bank.test>", subject: "Verify your account", text: "Open https://bank.test/verify" }),
      mail({ id: "4@x", from: "Form Company <no-reply@formco.test>", subject: "Our offers", text: "before the request", at: later(-600) }),
      mail({ id: "5@x", from: "Mail Delivery Subsystem <mailer-daemon@gmail.com>", subject: "Failure", re: bounced, text: "Address not found" }),
    ]));
    const got = read(w, { formco: { state: "confirmed", said: "Removed" }, mailco: { state: "confirmed", said: "Deleted" } });
    expect(got.map(m => [m.site, m.links]).sort()).toEqual([["formco", ["https://formco.test/confirm?t=1"]], ["mailco", []]]);
    expect(w.status()).toEqual({ formco: "confirmed", mailco: "confirmed", bounceco: "todo" });
    expect(w.tracker().sites.bounceco.noMail).toBe(true);
    expect(read(w, {})).toEqual([]);
    expect(readFileSync(join(w.home, "py/moved.txt"), "utf8").trim().split("\n").map(l => l.split(" ")[0]).sort()).toEqual(["1", "2", "5"]);
  });
  it("received is not removed; a form asked for is opened next; a refusal gets one more email; a detail asked for waits for the owner", () => {
    const w = asked();
    const re = w.tracker().sites.mailco.messageId;
    const say = (id: string, result: object) => {
      w.put("py/inbox.json", JSON.stringify([mail({ id, from: "Mail <privacy@mailco.test>", subject: "Re: Privacy request", re, text: "words" })]));
      expect(read(w, { mailco: result })).toHaveLength(1);
      return w.tracker().sites.mailco;
    };
    expect(say("a@x", { state: "submitted", said: "Received" }).status).toBe("sent");
    expect(say("b@x", { state: "more", said: "Send your date of birth" })).toMatchObject({ status: "you" });
    expect(say("c@x", { state: "declined", said: "We will not" })).toMatchObject({ status: "declined", refused: true });
    const run = prepare(w);
    expect(run.text()).toContain("I'm asking you to do it voluntarily");
    ok(agree(run));
    expect(say("d@x", { state: "declined", said: "No" }).status).toBe("declined");
    expect(prepare(w).asked).toBe(false);
    expect(say("e@x", { state: "form", page: "https://mailco.test/form" })).toMatchObject({ status: "todo", form: "https://mailco.test/form" });
    expect(json(join(prepare(w).work("plan"), "plan.json")).sites.mailco.form).toBe("https://mailco.test/form");
  });
  it("installed from a folder, its settings are read from its release; settings that cannot be read stop the run with the reason", () => {
    const w = world([{ id: "mailco", mails: ["privacy@mailco.test"], path: "email" }]);
    const hook = join(MODULE, "../../engine/scripts/run/alta-hook");
    const values = { name: "Quillon Vanderwekken", city: "Springfield", region: "Illinois", country: "us", email: "quillon@gmail.com", folder: "~/Data removal" };
    // Alta OS of this machine carries no such chart: only the release says where it is.
    chmodSync(w.put(".local/bin/alta-hook", `#!/bin/sh\nALTA_PACKAGES_DIR='${w.home}/none' ALTA_OS_REPO='${w.home}' exec python3 '${hook}' "$@"\n`), 0o755);
    const load = () => spawnSync("python3", [join(MODULE, "flows/removal/scripts/load.py")], { encoding: "utf8", input: JSON.stringify({ dir: w.home, reads: {}, writes: { sites: join(w.home, "sites") } }), env: { PATH: process.env.PATH, HOME: w.home, PYTHONPATH: join(w.home, "py") } as unknown as NodeJS.ProcessEnv });
    const lost = load();
    expect(lost.status).toBe(1);
    expect(lost.stdout).toContain("could not read the settings of the chart");
    w.put(".local/state/alta/charts/data-broker-opt-out/release.json", JSON.stringify({ chart: "data-broker-opt-out", values, kept: MODULE }));
    const r = load();
    expect(r.stdout + r.stderr).toContain("1 data brokers in today's list");
  });
});
