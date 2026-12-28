// The chart paperwork (modules/paperwork): Nora, who finds the invoices missing in the accounts. Its lint, its plan, the
// guard rails held outside the agent's words, and its two scripts run as the engine runs them, in a temporary home: the
// search in the mailboxes against a fake `imaplib` (no network, no mailbox), and the filing of what was found.
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { chartAt } from "./helpers/charts";

const { chartProblems } = await import("../core/charts/chart");
await import("../core/os/extension");
const { installPlan } = await import("../core/charts/plan");
const { checkFlow } = await import("../core/flows/flow");
const { readChartFolder } = await import("../packages/sdk/src/node");

const MODULE = join(import.meta.dirname, "../modules/paperwork");
const DIR = join(MODULE, "flows/missing-invoices");
const chart = () => chartAt(join(MODULE, "chart.json"));
const flow = JSON.parse(readFileSync(join(DIR, "flow.json"), "utf8"));
const step = (id: string) => flow.steps.find((s: any) => s.id === id);

describe("the chart", () => {
  it("passes alta lint --strict, and its flow too", () => {
    expect(chartProblems(chart(), { files: readChartFolder(MODULE), folder: "paperwork" } as never).map(p => `${p.rule} ${p.msg}`)).toEqual([]);
    const files = readdirSync(DIR, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => join(e.parentPath, e.name).slice(DIR.length + 1));
    expect(checkFlow(flow, { files, agents: ["paperwork"] })).toEqual([]);
  });
  it("its plan: the sites, the app passwords, then the agent and its flow", () => {
    const steps = installPlan(chart(), { values: { mailboxes: "a@gmail.com" } } as never).install.steps as any[];
    expect(steps.filter(s => s.run?.do === "browser.signin").map(s => s.run.args.site)).toEqual(["app.xolo.io", "dash.cloudflare.com", "accounts.google.com"]);
    expect(steps.some(s => s.run?.do === "flow.secret" && s.run.args.name === "MAILBOX_PASSWORDS")).toBe(true);
    const ids = steps.map(s => s.id);
    expect(ids.indexOf("part-agent-paperwork")).toBeLessThan(ids.indexOf("part-flow-missing-invoices"));
  });
  it("the agent has no command and sends nothing; the passwords go to the mail script only; one browser at a time", () => {
    const allow = chart().agents[0].permissions.tools.allow as string[];
    for (const t of ["shell.run", "channel.send", "agent.send", "secrets.use"]) expect(allow, t).not.toContain(t);
    const secret = flow.services.filter((s: any) => s.secret).map((s: any) => s.id);
    expect(flow.steps.filter((s: any) => secret.includes(s.service)).map((s: any) => [s.id, s.by])).toEqual([["mail", "script"]]);
    expect(flow.services.find((s: any) => s.id === "browser").limit).toEqual({ atOnce: 1 });
    expect(step("search")).toMatchObject({ each: "mail", service: "browser" });
  });
  it("the mail servers the script speaks to are exactly the hosts the service names", () => {
    const named = [...readFileSync(join(DIR, "scripts/mail.py"), "utf8").split("HOSTS = {")[1].split("}\n")[0].matchAll(/"([a-z0-9.]+)": \[/g)].map(m => m[1]).sort();
    expect(named).toEqual([...flow.services.find((s: any) => s.id === "mailboxes").hosts].sort());
    expect(chart().external.services.find((s: any) => s.id === "mailboxes").hosts.sort()).toEqual(named);
  });
});

// ---- The scripts ----

/** A PDF of one page that says these words. */
function pdf(words: string) {
  const text = `BT /F1 12 Tf 40 700 Td (${words.replace(/[()\\]/g, "\\$&")}) Tj ET`;
  const objects = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${text.length} >>\nstream\n${text}\nendstream`, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
  let out = "%PDF-1.4\n"; const at: number[] = [];
  objects.forEach((o, i) => { at.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  return Buffer.from(`${out}xref\n0 6\n0000000000 65535 f \n${at.map(a => `${String(a).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${out.length}\n%%EOF\n`, "latin1");
}
type Mail = { from: string; subject: string; date: string; text?: string; html?: string; pdfs?: [string, string][] };
function message(m: Mail) {
  const part = (type: string, body: string, more = "") => `--b\r\nContent-Type: ${type}\r\n${more}\r\n${body}\r\n`;
  return `From: ${m.from}\r\nSubject: ${m.subject}\r\nDate: ${new Date(`${m.date}T09:00:00Z`).toUTCString().replace("GMT", "+0000")}\r\nMIME-Version: 1.0\r\nContent-Type: multipart/mixed; boundary=b\r\n\r\n`
    + part("text/plain", m.text ?? "") + (m.html ? part("text/html", m.html) : "")
    + (m.pdfs ?? []).map(([name, words]) => part("application/pdf", pdf(words).toString("base64"), `Content-Disposition: attachment; filename="${name}"\r\nContent-Transfer-Encoding: base64\r\n`)).join("") + "--b--\r\n";
}
// In place of Python's own module: it refuses anything but reading.
const FAKE_IMAP = `
import json, os
class IMAP4:
    class error(Exception): pass
class IMAP4_SSL:
    def __init__(self, host, port, ssl_context=None, timeout=None):
        assert port == 993 and ssl_context.check_hostname
        self.host = host
    def login(self, user, password):
        box = json.load(open(os.path.join(os.path.dirname(__file__), "boxes.json"))).get(user)
        if not box or box["host"] != self.host or box["password"] != password: raise IMAP4.error("no")
        self.mails = box["mails"]
    def list(self): return "OK", [b'(\\\\HasNoChildren) "/" "INBOX"', b'(\\\\All) "/" "[Gmail]/All Mail"']
    def select(self, name, readonly=False):
        assert readonly and name == '"[Gmail]/All Mail"'
        return "OK", [b"1"]
    def uid(self, command, *args):
        if command == "SEARCH":
            word = args[-1].strip('"').lower()
            return "OK", [b" ".join(str(n).encode() for n, m in enumerate(self.mails) if word in m.lower())]
        assert command == "FETCH" and args[1] in ("(RFC822.SIZE)", "(BODY.PEEK[])"), args
        raw = self.mails[int(args[0])].encode("latin-1")
        return "OK", [b"1 (RFC822.SIZE %d)" % len(raw)] if "SIZE" in args[1] else [(b"1 (BODY[] {%d}" % len(raw), raw), b")"]
    def logout(self): pass
`;
let n = 0;
function world(answers: Record<string, string>, boxes: Record<string, { host: string; password: string; mails: Mail[] }> = {}) {
  const home = realpathSync(mkdtempSync(join(tmpdir(), "alta-paperwork-")));
  const put = (path: string, data: string | Buffer) => { mkdirSync(dirname(join(home, path)), { recursive: true }); writeFileSync(join(home, path), data); return join(home, path); };
  chmodSync(put(".local/bin/alta-hook", `#!/bin/sh\ncase "$1 $2 $3" in\n${Object.entries(answers).map(([k, v]) => `"param paperwork ${k}") echo '${v}';;`).join("\n")}\nesac\n`), 0o755);
  put("py/imaplib.py", FAKE_IMAP);
  put("py/boxes.json", JSON.stringify(Object.fromEntries(Object.entries(boxes).map(([k, b]) => [k, { ...b, mails: b.mails.map(message) }]))));
  const run = (script: string, reads: Record<string, unknown>, name: string, env: Record<string, string> = {}) => {
    const out = join(home, "work", `${name}-${++n}`);
    mkdirSync(out, { recursive: true });
    const r = spawnSync("python3", [join(DIR, "scripts", script)], { encoding: "utf8", input: JSON.stringify({ reads, writes: { [name]: out } }),
      env: { PATH: process.env.PATH, HOME: home, LANG: "C.UTF-8", TMPDIR: join(home, "tmp"), PYTHONPATH: join(home, "py"), PYTHONDONTWRITEBYTECODE: "", ...env } });
    return { out, code: r.status, last: JSON.parse(r.stdout.trim().split("\n").pop() || "{}"), err: r.stderr };
  };
  const expenses = (rows: unknown[]) => dirname(put(`e${++n}/expenses.json`, JSON.stringify({ expenses: rows })));
  return { home, put, run, expenses };
}
const e = (date: string, supplier: string, amount: string, currency = "USD") => ({ date, supplier, amount, currency });
const json = (p: string) => JSON.parse(readFileSync(p, "utf8"));
// The words of a PDF are read by pdftotext, or by macOS itself.
const reads = process.platform === "darwin" || spawnSync("pdftotext", ["-v"]).status === 0;

describe.runIf(reads)("mail: the invoice of each expense in the mailboxes", () => {
  const cf = (date: string, total: string): Mail => ({ from: "Cloudflare <billing@stripe.com>", subject: "Your receipt", date, pdfs: [["Receipt.pdf", `Cloudflare receipt ${date} paid $${total}`], ["Invoice.pdf", `Cloudflare invoice ${date} total $${total}`]] });
  const boxes = {
    "pro@gmail.com": { host: "imap.gmail.com", password: "aaaabbbb", mails: [cf("2026-11-03", "25.00"), cf("2026-12-03", "25.00"),
      { from: "GitHub <billing@github.com>", subject: "Receipt", date: "2026-12-06", pdfs: [["github.pdf", "GitHub invoice total $10.80"]] } as Mail,
      { from: "Acme <hello@acme.test>", subject: "Invoice ready", date: "2026-12-07", html: '<a href="https://acme.test/invoice/77">View</a> <a href="https://evil.example/invoice/1">x</a>' } as Mail] },
    "me@icloud.com": { host: "imap.mail.me.com", password: "ccccdddd", mails: [{ from: "Figma <no-reply@figma.com>", subject: "Facture", date: "2026-12-05", pdfs: [["f.pdf", "Figma facture total 1.234,56 EUR"]] } as Mail] },
  };
  const rows = [e("2026-12-03", "CLOUDFLARE", "25.00"), e("2026-11-03", "CLOUDFLARE", "25.00"), e("2026-12-05", "PAYPAL *FIGMA", "1234.56", "EUR"), e("2026-12-06", "GITHUB, INC.", "10.00", "EUR"), e("2026-12-07", "ACME", "40.00", "EUR")];
  it("takes a PDF with the supplier and the exact amount, one per expense; leaves the rest open with what is close", () => {
    const w = world({ mailboxes: "pro@gmail.com, me@icloud.com" }, boxes);
    const r = w.run("mail.py", { expenses: w.expenses(rows) }, "mail", { MAILBOX_PASSWORDS: "aaaa bbbb, cccc dddd" });
    expect(r.code, r.err + JSON.stringify(r.last)).toBe(0);
    const m = json(join(r.out, "mail.json"));
    expect(m.expenses.map((x: any) => [x.state, x.date])).toEqual([["found", "2026-12-03"], ["found", "2026-11-03"], ["found", "2026-12-05"], ["open", "2026-12-06"], ["open", "2026-12-07"]]);
    expect(new Set(m.expenses.slice(0, 3).map((x: any) => x.file)).size).toBe(3);
    expect(m.expenses[3].candidates[0]).toMatchObject({ name: "github.pdf", named: true, amount: false });
    expect(m.expenses[4].candidates[0].links).toEqual(["https://acme.test/invoice/77"]);
    expect(json(join(r.out, "items.json")).items.map((x: any) => x.id)).toEqual(["e4", "e5"]);
    // The engine refuses a copy of the flow that holds a file more: Python leaves none beside the scripts.
    expect(existsSync(join(DIR, "scripts/__pycache__"))).toBe(false);
  });
  it("an open expense carries the page and the Google account given for its supplier; a line not understood is said", () => {
    const w = world({ mailboxes: "pro@gmail.com, me@icloud.com" }, boxes);
    w.put("Invoices/suppliers.txt", "# a note\nHosting https://www.acme.test/billing Me@Example.com\n\nGithub https://github.com/settings/billing\nFigma http://figma.test\n");
    const env = { MAILBOX_PASSWORDS: "aaaabbbb,ccccdddd" };
    const m = json(join(w.run("mail.py", { expenses: w.expenses([...rows, e("2026-12-08", "VERCEL INC", "20.00")]) }, "mail", env).out, "mail.json"));
    expect(m.expenses.map((x: any) => x.site)).toEqual([undefined, undefined, undefined, { page: "https://github.com/settings/billing" }, { page: "https://www.acme.test/billing", google: "me@example.com" }, undefined]);
    expect(m.suppliers).toEqual(["Figma http://figma.test"]);
    const fresh = world({ mailboxes: "pro@gmail.com, me@icloud.com" }, boxes);
    expect(json(join(fresh.run("mail.py", { expenses: fresh.expenses(rows) }, "mail", env).out, "mail.json")).suppliers).toEqual([]);
    expect(readFileSync(join(fresh.home, "Invoices/suppliers.txt"), "utf8")).toMatch(/^# Where the suppliers keep their invoices/);
  });
  it("one mailbox refused is said and the other is read; none read is a failure, never an empty result", () => {
    const w = world({ mailboxes: "pro@gmail.com me@icloud.com" }, boxes);
    const r = w.run("mail.py", { expenses: w.expenses(rows) }, "mail", { MAILBOX_PASSWORDS: "wrong,ccccdddd" });
    expect(json(join(r.out, "mail.json")).mailboxes.map((x: any) => x.ok)).toEqual([false, true]);
    const none = w.run("mail.py", { expenses: w.expenses(rows) }, "mail", { MAILBOX_PASSWORDS: "wrong,wrong" });
    expect([none.code, none.last.error.en]).toEqual([1, expect.stringMatching(/^No mailbox could be read/)]);
    expect(w.run("mail.py", { expenses: w.expenses(rows) }, "mail", { MAILBOX_PASSWORDS: "aaaabbbb" }).last.error.en).toMatch(/one password is needed for each mailbox/);
  });
});

it("mail: an expense that cannot be read whole fails, never guessed", () => {
  const w = world({ mailboxes: "a@gmail.com" });
  expect(w.run("mail.py", { expenses: w.expenses([e("Dec 3", "X", "1")]) }, "mail").last.error.en).toMatch(/^Expense 1 has no readable date/);
});

describe("file: only checked PDFs reach the folder", () => {
  const open = (id: string, supplier: string, cents = 4000) => ({ id, date: "2026-12-07", supplier, cents, currency: "EUR", key: id, label: `2026-12-07 ${supplier} 40.00 EUR`, state: "open" });
  function filing(answers: Record<string, string>, found: Record<string, (w: ReturnType<typeof world>) => unknown>) {
    const w = world({ folder: "~/Invoices", ...answers });
    const mail = dirname(w.put("mail/mail.json", JSON.stringify({ mailboxes: [], expenses: Object.keys(found).map((id, i) => open(id, `ACME ${i}`)) })));
    const past = new Date(Date.now() - 60_000);
    utimesSync(join(mail, "mail.json"), past, past);
    const sites = Object.fromEntries(Object.entries(found).map(([id, f]) => [id, dirname(w.put(`sites/${id}/found.json`, JSON.stringify(f(w))))]));
    return { w, r: w.run("file.py", { mail, sites }, "report") };
  }
  const got = (name: string, words: string) => (w: ReturnType<typeof world>) => ({ state: "downloaded", file: w.put(`tmp/openclaw/downloads/${name}`, pdf(words)) });
  it("files a download of the browser; refuses a file from elsewhere, a page, an old file, the same file twice", () => {
    const { w, r } = filing({}, {
      e1: got("a.pdf", "Acme invoice 40.00 EUR"),
      e2: x => ({ state: "downloaded", file: x.put("Documents/private.pdf", pdf("private 40.00")) }),
      e3: x => ({ state: "downloaded", file: x.put("tmp/openclaw/downloads/page.pdf", "<html>") }),
      e4: x => { const f = x.put("tmp/openclaw/downloads/old.pdf", pdf("old 40.00")); utimesSync(f, 1, 1); return { state: "downloaded", file: f }; },
      e5: got("again.pdf", "Acme invoice 40.00 EUR"),
      e6: () => ({ state: "signin", page: "https://acme.test/login" }),
      e7: () => ({ state: "mail", file: "files/../../../.ssh/id.pdf" }),
    });
    expect(r.code, r.err).toBe(0);
    expect(readdirSync(join(w.home, "Invoices/2026-12"))).toEqual(["2026-12-07 ACME 0 40.00 EUR.pdf"]);
    expect(json(join(r.out, "report.json")).missing.map((m: any) => [m.id, m.why])).toEqual([["e2", "refused"], ["e3", "refused"], ["e4", "refused"], ["e5", "refused"], ["e6", "signin"], ["e7", "refused"]]);
    expect(readFileSync(join(w.home, "Invoices/missing.md"), "utf8")).toContain("sign-in needed / connexion nécessaire (https://acme.test/login)");
  });
  it.runIf(reads)("marks to check an invoice without the amount or without the company's name", () => {
    const { r } = filing({ company: "Example OÜ" }, { e1: got("a.pdf", "Bill to Example OU, 40.00 EUR"), e2: got("b.pdf", "Bill to Jane Doe, 40.00 EUR"), e3: got("c.pdf", "Bill to Example OU, 41.00 EUR") });
    const x = json(join(r.out, "report.json"));
    expect(x.filed.map((f: any) => f.id)).toEqual(["e1"]);
    expect(x.check.map((c: any) => [c.id, c.doubts[0][0]])).toEqual([["e2", "Example OÜ is not named in it"], ["e3", "the exact amount was not read in it"]]);
  });
  it("a missing invoice names the page given for its supplier when the search gave none", () => {
    const w = world({ folder: "~/Invoices" });
    const mail = dirname(w.put("mail/mail.json", JSON.stringify({ mailboxes: [], suppliers: ["Figma http://figma.test"], expenses: [{ ...open("e1", "ACME"), site: { page: "https://acme.test/billing" } }] })));
    expect(json(join(w.run("file.py", { mail, sites: {} }, "report").out, "report.json")).missing[0]).toMatchObject({ why: "lost", where: "https://acme.test/billing" });
    expect(readFileSync(join(w.home, "Invoices/missing.md"), "utf8")).toContain("non comprises\n\n- Figma http://figma.test");
  });
  it("a folder outside the home folder is refused", () => {
    expect(filing({ folder: "/etc" }, { e1: () => ({ state: "missing" }) }).r.last.error.en).toMatch(/must be a folder of the home folder/);
  });
});
