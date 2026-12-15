// The agents of tests/space-team-e2e.test.ts, played by the fake OpenClaw (FAKE_OPENCLAW_SCENARIO=space-team): the
// director of a space (team-lead) and its marketer (marketing-machine). A turn of a thread is answered as a member or
// a lead would; a step of a flow writes, in the folders the message names, the files its brief asks for. The site's
// git folder of the test is FAKE_SITE_FOLDER. Nothing here reaches the network or a real agent.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** The folders a flow step's message asks to write in: { <name>: <path> }. */
function writesOf(text) {
  const out = {};
  const at = text.indexOf("Write your results as files in these folders");
  if (at < 0) return out;
  for (const line of text.slice(at).split("\n").slice(1)) {
    const m = /^- ([a-z][a-z0-9-]*): (\/\S+)$/.exec(line.trim());
    if (!m) break;
    out[m[1]] = m[2];
  }
  return out;
}
const put = (dir, name, body) => { mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, name), typeof body === "string" ? body : JSON.stringify(body, null, 2)); };

// The fixes of the audit: three on the home page of the test's site, each found once in index.html.
const FIXES = [
  { id: "home-title", field: "Title of the page", find: "<title>Home</title>", replace: "<title>Scented candles · Maison Lune</title>" },
  { id: "home-description", field: "Description", find: '<meta name="description" content="">', replace: '<meta name="description" content="Candles poured by hand in Lyon.">' },
  { id: "home-heading", field: "First heading", find: "<h1>Welcome</h1>", replace: "<h1>Candles poured by hand</h1>" },
];

export default function play({ agent, session, text, env }) {
  if (session.startsWith("alta-thread-")) {
    // A task the marketer takes its time over: the thread is still waiting when its space is removed.
    if (agent.endsWith("--marketer") && text.includes("spring range")) return new Promise(r => setTimeout(() => r("Still on it."), 15000));
    if (agent.endsWith("--marketer")) return 'The ad is prepared, paused, for the winter candles.\n{"thread":"done","note":"Ad prepared, paused: winter candles, 5 euros a day."}';
    return "Thanks, noted.";
  }
  const flow = /^Flow: ([a-z][a-z0-9-]*) /m.exec(text)?.[1], step = / · step ([a-z][a-z0-9-]*)/.exec(text)?.[1];
  if (!flow || !step) return undefined;
  const w = writesOf(text), site = env.FAKE_SITE_FOLDER ?? "";
  const target = state => ({ folder: site, articles: "content/blog", address: "https://maison-lune.example", state });
  switch (`${flow}/${step}`) {
    case "week/write": put(w.part, "week.md", "# Marketing, this week\n\nOne audit, two drafts."); break;
    case "seo-audit/locate": put(w.target, "target.json", target("proposed")); break;
    case "seo-audit/audit":
      put(w.report, "report.md", "# Audit\n\nThree fixes on the home page.");
      for (const f of FIXES) put(w.fixes, `${f.id}.json`, { ...f, page: "/", file: "index.html", gain: "Position 11", source: "the site" });
      put(w.fixes, "items.json", { items: FIXES.map(f => ({ id: f.id, title: `/ · ${f.field}`, file: `${f.id}.json` })) });
      break;
    case "seo-audit/recheck": put(w.confirmed, "target.json", target("confirmed")); break;
    case "blog-daily/gather":
      put(w.drafts, "candles.md", "# Candles\n\nA draft.");
      put(w.drafts, "items.json", { items: [{ id: "candles", title: "Candles", file: "candles.md" }] });
      put(w.target, "target.json", target("confirmed"));
      break;
    default: for (const [name, dir] of Object.entries(w)) put(dir, `${name}.md`, `# ${name}\n`);
  }
  return `Done.\n{"note":"${flow}/${step} written"}`;
}
