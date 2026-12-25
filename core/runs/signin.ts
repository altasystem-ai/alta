// Sign-in with a program's own command line, as the standard declares it (docs/standards/runs-routes-checks.md,
// "Sign-in"). One executor, `signin.cli`, runs any tool of the closed table below in one of six shapes (`flow`); one
// check, `signin { tool }`, proves it. A step only names a tool, a flow and the hosts its link may point at:
// the program, its arguments and the widest list of hosts are data written here, in code. A pack never adds a
// program, an argument or a host outside this table (AGENTS.md §1, closed lists).
//
// The six flows (the SDK's sign-in templates, one per flow):
//   link-code     the program prints a sign-in link; the page shows it as a button that opens the owner's own
//                 browser; the code the provider then shows is pasted in the page, and goes to the program's standard
//                 input as a secret (Claude Code: `claude auth login`).
//   page-code     a page of the provider, at a fixed address of the table, gives a one-time code; the page shows a
//                 button that opens it, and the code pasted in the page goes to the program's standard input as a
//                 secret (rmapi: my.remarkable.com/device/desktop/connect, then `rmapi ls /` reads the code).
//   device-code   the program prints a link and a short code; the page shows both; the owner types the code on the
//                 provider's page; the program waits for the provider by itself (Codex `login --device-auth`, gh).
//   email-link    the program sends an e-mail (or shows a link) and waits; the owner confirms in their own browser;
//                 the program, then the proof, see it.
//   secret        a password or a token typed in the page goes to the program's standard input (AGENTS.md §2).
//   tool-browser  the program's own flow in a Terminal window on the owner's Mac (it opens that Mac's browser):
//                 local, with a screen only.
//
// Nothing here runs anything: the server (server/exec/signin-cli.mjs) reads this table, and the SDK checks packs
// against it. The functions at the end read a program's output (link, code, prompt, problem) and are pure.

import type { Need } from "../platform/platform";

export const SIGNIN_FLOWS = ["link-code", "page-code", "device-code", "email-link", "secret", "tool-browser"] as const;
export type SigninFlow = (typeof SIGNIN_FLOWS)[number];
/** Flows whose program prints a link the page shows: each needs its hosts. */
export const LINK_FLOWS: readonly SigninFlow[] = ["link-code", "page-code", "device-code", "email-link"];
/** Flows where the person pastes a code the provider's page shows. */
export const CODE_FLOWS: readonly SigninFlow[] = ["link-code", "page-code"];
/** What each flow needs from the host (a Terminal window and a screen for the tool's own browser flow). */
export const FLOW_NEEDS: Readonly<Record<SigninFlow, readonly Need[]>> = {
  "link-code": [], "page-code": [], "device-code": [], "email-link": [], secret: [], "tool-browser": ["terminal", "gui"],
};

type T2 = { en: string; fr: string };

/** One way a tool signs in: constant arguments, and how to read what it prints. */
export interface SigninWay {
  /** The program's arguments, constant. */
  argv: readonly string[];
  /** link flows: the hosts its link may point at (the widest list; a pack declares a part of it). https only. */
  hosts?: readonly string[];
  /** link flows: the paths its link may have (exact, or a prefix ending with "/"). */
  paths?: readonly string[];
  /** page-code: the provider's page that gives the code (https, one of `hosts`, one of `paths`), known before the run. */
  page?: string;
  /** device-code: the shape of the short code the owner types on the provider's page (anchored). */
  code?: string;
  /** link-code: a piece of the line that asks for the code (the program waits on its standard input). */
  prompt?: string;
  /** Environment variables set to a program that opens nothing, so no browser opens on the machine of the server. */
  noBrowser?: readonly string[];
  /** Lines the program writes about a pasted code it did not take, while it still waits: key → a piece of the line. */
  problems?: Readonly<Record<string, string>>;
  /** Minutes before the engine stops waiting (the provider's link or code expires). */
  minutes: number;
  /** secret: what the owner types is a password, not a key (the words of the field; absent: a key). */
  secret?: "password";
}

export interface SigninTool {
  id: string;
  /** The program's name (found by the server in its PATH). */
  program: string;
  /** What the owner signs in to ("Claude", "GitHub"). */
  label: T2;
  /** The program, as the owner knows it ("Claude Code", "GitHub CLI"). */
  product: string;
  /** The flows it offers. */
  ways: Partial<Record<SigninFlow, SigninWay>>;
  /** The proof (check `signin { tool }`): read only, never a token, an e-mail or an account name. `read: "file"`:
   *  one of `files` (~ is the home folder) exists; nothing is run and the file is never read. */
  status: { argv: readonly string[]; read: "json-loggedIn" | "json-authenticated" | "exit-0" | "file"; files?: readonly string[] };
  /** Where its key is made, for a tool signed in to with a key: the page opens it above the field (https only). */
  page?: string;
  /** The package of `pkg.install` that installs it (the card's "Install it first"). */
  pkg?: string;
  /**
   * The tool's own command that renews its session with what it already holds: no secret typed, same account, same
   * scopes (the repair `signin.refresh`). Absent: the tool renews by itself when used, or has no such command; the
   * repair is then never offered. Only set once the real command was verified.
   */
  refresh?: { argv: readonly string[] };
  /**
   * An account, a key or a device a person connected: one already there on the machine is shown and confirmed before
   * it is used, never taken silently (`POST /api/system/signins/try`). Absent: nobody's account (the machine's own
   * Postgres). `account`: the field of the status' JSON that names it.
   */
  kept?: { account?: string };
  /**
   * The question that makes the account answer now, asked to its provider (the check `signin { tool, live: true }`): the
   * status only says that something is kept on the machine, also for an account or a key that is refused. It holds when
   * the program ends well and its standard output matches `says`, whose first group, when it has one, is the
   * account's name. Exit 3 of Alta's own programs: the provider was not reached. Absent: the tool has no question that
   * changes nothing (`wacli doctor --connect` opens the WhatsApp session, and could take messages that wait for it).
   */
  live?: { argv: readonly string[]; says: string };
  /**
   * How another account takes the place of the one there, for a tool that would otherwise go on with it: `config`, the
   * variable that names its file (the sign-in is made in a new file, which replaces the old one only once it ended
   * well), or `leave`, the arguments that sign out first.
   */
  replace?: { config: string } | { leave: readonly string[] };
  /** Where the program keeps the key typed in the page, said under its field: a file of the owner's home, mode 600. */
  keeps?: string;
  /** A practice tool for authors: its program exists only in the test sandbox (tests/fakes/bin). */
  practice?: boolean;
}

/** A mind is asked one short question. A whole word OK: "OAuth token has expired" holds the letters and is no answer. */
const ASK_OK = "Reply with the single word OK";
const SAYS_OK = "(?<![A-Za-z0-9_])[Oo][Kk](?![A-Za-z0-9_])";
const CLAUDE_HOSTS = ["claude.ai", "claude.com", "platform.claude.com", "console.anthropic.com"] as const;

/**
 * The closed table. Each row was read from the tool itself:
 *   claude  Claude Code 2.1: `claude auth login` prints "If the browser didn't open, visit: <link>" then "Paste code
 *           here if prompted >" and reads a line on its standard input (also when it is not a terminal). It opens a
 *           browser with $BROWSER when set. Its link: https://claude.ai/oauth/authorize?… (short form) or
 *           https://claude.com/cai/oauth/authorize?…, https://platform.claude.com/oauth/authorize?… (Console).
 *   codex   Codex CLI: `codex login --device-auth` prints https://auth.openai.com/codex/device and a one-time code
 *           (codex-rs/login/src/device_code_auth.rs); `codex login --with-api-key` reads a key on standard input.
 *   gh      GitHub CLI 2.106: `gh auth login --web` without a terminal prints "First copy your one-time code: XXXX-XXXX"
 *           and "Open this URL to continue in your web browser:" and the device page of github.com; `--with-token`
 *           reads a token on standard input. It opens a browser with $GH_BROWSER, else $BROWSER.
 *   openai, voyage  `alta-memory-key`: the key of a cloud embeddings provider (the need `embeddings`, RFC 0005 §1),
 *           kept by the memory in its own config, mode 600. `set <provider>` reads the key on its standard input and
 *           stores it; `status <provider>` exits 0 when a key is set (it never prints or reads it back).
 *           `live <provider>` asks the provider whether it accepts the key: it prints "accepted" and exits 0, exits 1 when
 *           the key is refused, 3 when the provider was not reached. The same for `alta-mind-key`.
 *   gemini  `alta-mind-key` (RFC 0028): the Gemini API key of the mind `gemini`. `set gemini` reads the key on its
 *           standard input and writes it in the runtime's own secret store (the runtime's documented place for a
 *           provider key, mode 600, RFC 0028 §3); `status gemini` exits 0 when a key is there (it never prints or reads it back).
 *   elevenlabs  `alta-voice-key` (RFC 0058): the ElevenLabs API key of the voice `elevenlabs`, in a file of its own
 *           (~/.config/alta/voice/elevenlabs.key, mode 600). The same three commands as `alta-memory-key`.
 *   antigravity  Google's Antigravity CLI 1.6.1 (`agy`, read from the CLI itself, December 2026): `agy login --no-browser`
 *           prints "Open this URL in a browser to sign in with Google:", https://accounts.google.com/o/oauth2/auth?…, then
 *           "Paste the authorization code (or full callback URL) and press Enter:", and reads the authorization code
 *           the page then gives on its standard input; `agy login` is its own browser flow; `agy login --status` exits 0
 *           when signed in, 1 otherwise. The CLI keeps its own sign-in (~/.gemini/antigravity-cli): the runtime that
 *           thinks with Antigravity launches `agy acp` and holds no token of it. `agy -p "<prompt>"` runs one prompt and
 *           prints the answer.
 *   postgres  `alta-database`: the Postgres already on the machine, when the need `database` is bound to it (RFC 0015).
 *           `set` reads on its standard input the password of the role `postgres`, or `<role>:<password>`, uses it once
 *           to create a role for Alta with a password made on the machine, and keeps that one in the owner's keychain;
 *           `status` exits 0 when that Postgres lets Alta in (with no password at all on one that trusts the owner's user).
 *   wacli   wacli 0.26 (its docs/auth.md and cmd/wacli/auth.go): `wacli auth` pairs a WhatsApp linked device
 *           by a QR code printed in the terminal, scanned from the phone's Linked devices screen, then syncs once.
 *           `wacli --read-only --json auth status` reads the local store only and prints
 *           {"success": true, "data": {"authenticated": <bool>, …}}, exit 0 either way (only `authenticated` is read).
 *           `wacli auth logout` ends the linked device; on one still linked, `wacli auth` only syncs again.
 *   rmapi   rmapi 0.0.35 (ddvk): without a pairing, `rmapi ls /` asks for the one-time code of
 *           https://my.remarkable.com/device/desktop/connect (8 letters) and reads it on its standard input; with it,
 *           it lists the tablet and keeps its token in ~/Library/Application Support/rmapi/rmapi.conf (macOS) or
 *           ~/.config/rmapi/rmapi.conf. Without a pairing and without input it ends with an error (exit 2).
 *           `rmapi account` asks the reMarkable cloud and prints "User: <e-mail>, SyncVersion: <n>". Its file is the one
 *           $RMAPI_CONFIG names, when set.
 *   plaud   Plaud's own command line 0.3.21 (the npm package `@plaud-ai/cli`, RFC 0073): `plaud login` opens a page of
 *           Plaud in the browser of the machine, where the owner allows the program (its own browser flow only: no
 *           link or code to hand over); `plaud logout` ends the session, which the program keeps itself in ~/.plaud.
 *           No command of it is known to read that session without the network: the status is
 *           `plaud recordings list --limit 1 --json`, which asks Plaud's servers for one recording and exits 0 only when
 *           signed in (its output is not read). So the status needs the network, and the live question is the same
 *           call, held when it prints JSON.
 *   practice  `alta-signin-practice`: every flow, for authors and tests; only in the test sandbox.
 */
export const SIGNIN_TOOLS: readonly SigninTool[] = [
  {
    id: "claude", program: "claude", label: { en: "Claude", fr: "Claude" }, product: "Claude Code", pkg: "claude",
    ways: {
      "link-code": {
        argv: ["auth", "login"], hosts: CLAUDE_HOSTS, paths: ["/oauth/authorize", "/cai/oauth/authorize"],
        prompt: "Paste code here", noBrowser: ["BROWSER"], minutes: 15,
        problems: {
          incomplete: "doesn't look like the full code",
          local: "only works in a browser on this machine",
          address: "That's a web address, not the code",
          verification: "looks like a verification code",
        },
      },
      "tool-browser": { argv: ["auth", "login"], minutes: 15 },
    },
    status: { argv: ["auth", "status", "--json"], read: "json-loggedIn" },
    kept: { account: "email" },
    live: { argv: ["-p", "--no-session-persistence", ASK_OK], says: SAYS_OK },
  },
  {
    id: "codex", program: "codex", label: { en: "ChatGPT", fr: "ChatGPT" }, product: "Codex", pkg: "codex",
    ways: {
      "device-code": { argv: ["login", "--device-auth"], hosts: ["auth.openai.com"], paths: ["/codex/device"], code: "^[A-Z0-9]{4,8}(-[A-Z0-9]{4,8}){1,2}$", noBrowser: ["BROWSER"], minutes: 15 },
      secret: { argv: ["login", "--with-api-key"], minutes: 2 },
      "tool-browser": { argv: ["login"], minutes: 15 },
    },
    status: { argv: ["login", "status"], read: "exit-0" },
    kept: {},
    live: { argv: ["exec", "--ephemeral", "--skip-git-repo-check", "--sandbox", "read-only", ASK_OK], says: SAYS_OK },
  },
  {
    id: "gh", program: "gh", label: { en: "GitHub", fr: "GitHub" }, product: "GitHub CLI",
    ways: {
      "device-code": { argv: ["auth", "login", "--hostname", "github.com", "--git-protocol", "https", "--web"], hosts: ["github.com"], paths: ["/login/device"], code: "^[A-Z0-9]{4}-[A-Z0-9]{4}$", noBrowser: ["GH_BROWSER", "BROWSER"], minutes: 15 },
      secret: { argv: ["auth", "login", "--hostname", "github.com", "--with-token"], minutes: 2 },
      "tool-browser": { argv: ["auth", "login", "--hostname", "github.com", "--git-protocol", "https", "--web"], minutes: 15 },
    },
    status: { argv: ["auth", "status", "--hostname", "github.com"], read: "exit-0" },
    kept: {},
    live: { argv: ["api", "user", "--hostname", "github.com", "--jq", ".login"], says: "^([A-Za-z0-9-]+)$" },
  },
  {
    id: "openai", program: "alta-memory-key", label: { en: "OpenAI", fr: "OpenAI" }, product: "Alta", page: "https://platform.openai.com/api-keys",
    ways: { secret: { argv: ["set", "openai"], minutes: 2 } },
    status: { argv: ["status", "openai"], read: "exit-0" },
    kept: {},
    keeps: "~/.gbrain/config.json",
    live: { argv: ["live", "openai"], says: "^accepted$" },
  },
  {
    id: "voyage", program: "alta-memory-key", label: { en: "Voyage AI", fr: "Voyage AI" }, product: "Alta", page: "https://dashboard.voyageai.com/",
    ways: { secret: { argv: ["set", "voyage"], minutes: 2 } },
    status: { argv: ["status", "voyage"], read: "exit-0" },
    kept: {},
    keeps: "~/.gbrain/config.json",
    live: { argv: ["live", "voyage"], says: "^accepted$" },
  },
  {
    id: "gemini", program: "alta-mind-key", label: { en: "Gemini API", fr: "API Gemini" }, product: "Alta", page: "https://aistudio.google.com/apikey",
    ways: { secret: { argv: ["set", "gemini"], minutes: 2 } },
    status: { argv: ["status", "gemini"], read: "exit-0" },
    kept: {},
    live: { argv: ["live", "gemini"], says: "^accepted$" },
  },
  {
    id: "elevenlabs", program: "alta-voice-key", label: { en: "ElevenLabs", fr: "ElevenLabs" }, product: "Alta", page: "https://elevenlabs.io/app/settings/api-keys",
    ways: { secret: { argv: ["set", "elevenlabs"], minutes: 2 } },
    status: { argv: ["status", "elevenlabs"], read: "exit-0" },
    kept: {},
    keeps: "~/.config/alta/voice/elevenlabs.key",
    live: { argv: ["live", "elevenlabs"], says: "^accepted$" },
  },
  {
    id: "antigravity", program: "agy", label: { en: "Antigravity", fr: "Antigravity" }, product: "Antigravity CLI", pkg: "antigravity",
    ways: {
      "link-code": { argv: ["login", "--no-browser"], hosts: ["accounts.google.com"], paths: ["/o/oauth2/"], prompt: "Paste the authorization code", noBrowser: ["BROWSER"], minutes: 10 },
      "tool-browser": { argv: ["login"], minutes: 10 },
    },
    status: { argv: ["login", "--status"], read: "exit-0" },
    kept: {},
    live: { argv: ["-p", ASK_OK], says: SAYS_OK },
  },
  {
    id: "postgres", program: "alta-database", label: { en: "Postgres", fr: "Postgres" }, product: "Alta",
    ways: { secret: { argv: ["set"], minutes: 2, secret: "password" } },
    status: { argv: ["status"], read: "exit-0" },
  },
  {
    id: "wacli", program: "wacli", label: { en: "WhatsApp", fr: "WhatsApp" }, product: "wacli", pkg: "wacli",
    ways: { "tool-browser": { argv: ["auth"], minutes: 15 } },
    status: { argv: ["--read-only", "--json", "auth", "status"], read: "json-authenticated" },
    kept: {}, replace: { leave: ["auth", "logout"] },
  },
  {
    id: "rmapi", program: "rmapi", label: { en: "reMarkable", fr: "reMarkable" }, product: "rmapi", pkg: "rmapi",
    ways: {
      "page-code": { argv: ["ls", "/"], page: "https://my.remarkable.com/device/desktop/connect", hosts: ["my.remarkable.com"], paths: ["/device/desktop/connect"], minutes: 10 },
    },
    status: { argv: [], read: "file", files: ["~/Library/Application Support/rmapi/rmapi.conf", "~/.config/rmapi/rmapi.conf"] },
    kept: {}, live: { argv: ["account"], says: "^User: ([^\\s,]+)" }, replace: { config: "RMAPI_CONFIG" },
  },
  {
    id: "plaud", program: "plaud", label: { en: "Plaud", fr: "Plaud" }, product: "Plaud CLI", pkg: "plaud",
    ways: { "tool-browser": { argv: ["login"], minutes: 15 } },
    status: { argv: ["recordings", "list", "--limit", "1", "--json"], read: "exit-0" },
    kept: {}, live: { argv: ["recordings", "list", "--limit", "1", "--json"], says: "^\\s*[{[]" }, replace: { leave: ["logout"] },
  },
  {
    id: "practice", program: "alta-signin-practice", label: { en: "Alta Practice", fr: "Alta Practice" }, product: "Alta Practice", practice: true,
    ways: {
      "link-code": { argv: ["login", "--link"], hosts: ["signin.example.com"], paths: ["/authorize"], prompt: "Paste the code", noBrowser: ["BROWSER"], minutes: 15, problems: { incomplete: "not a whole code" } },
      "page-code": { argv: ["login", "--page-code"], page: "https://signin.example.com/connect", hosts: ["signin.example.com"], paths: ["/connect"], minutes: 15 },
      "device-code": { argv: ["login", "--device"], hosts: ["signin.example.com"], paths: ["/device"], code: "^[A-Z0-9]{4}-[A-Z0-9]{4}$", minutes: 15 },
      "email-link": { argv: ["login", "--email"], hosts: ["signin.example.com"], paths: ["/check-your-email"], minutes: 15 },
      secret: { argv: ["login", "--token"], minutes: 2 },
      "tool-browser": { argv: ["login", "--browser"], minutes: 15 },
    },
    status: { argv: ["status"], read: "exit-0" },
    kept: {},
    refresh: { argv: ["refresh"] },
  },
];

export const SIGNIN_TOOL_IDS: readonly string[] = SIGNIN_TOOLS.map(t => t.id);
export const signinTool = (id: unknown) => SIGNIN_TOOLS.find(t => t.id === id);
export const signinWay = (tool: unknown, flow: unknown): SigninWay | undefined => signinTool(tool)?.ways[flow as SigninFlow];
/** The flow a tool uses when a step names none: the first link flow it has, else its first flow. */
export function defaultFlow(tool: unknown): SigninFlow | undefined {
  const t = signinTool(tool);
  if (!t) return undefined;
  return (["link-code", "page-code", "device-code", "email-link"] as SigninFlow[]).find(f => t.ways[f]) ?? (Object.keys(t.ways)[0] as SigninFlow);
}

const HOST = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;
/** The `hosts` argument of a step: a comma list of host names (no scheme, no port, no path). */
export const HOSTS_PATTERN = "^[a-z0-9.-]{3,253}(,[a-z0-9.-]{3,253}){0,7}$";
export const splitHosts = (v: unknown): string[] => (typeof v === "string" ? v.split(",").map(s => s.trim()).filter(Boolean) : []);

/**
 * The problems of a step's `signin.cli` arguments against the table (beyond the executor table's own rules):
 * a known tool, a flow it offers, hosts that are its own, hosts only for a flow that shows a link.
 * Each problem starts with a word the SDK maps to its rule (tool, flow, hosts).
 */
export function signinArgsProblems(args: Record<string, unknown>): string[] {
  const p: string[] = [];
  const t = signinTool(args.tool);
  if (!t) return typeof args.tool === "string" ? [`tool ${args.tool} is not a sign-in tool of this version (${SIGNIN_TOOL_IDS.join(", ")})`] : [];
  const flow = (args.flow ?? defaultFlow(t.id)) as SigninFlow;
  const way = t.ways[flow];
  if (!way) { p.push(`flow ${String(flow)} is not offered by ${t.id} (${Object.keys(t.ways).join(", ")})`); return p; }
  const hosts = splitHosts(args.hosts);
  if (args.hosts !== undefined) {
    if (!LINK_FLOWS.includes(flow)) p.push(`hosts are only for a flow that shows a link (${LINK_FLOWS.join(", ")})`);
    else for (const h of hosts) {
      if (!HOST.test(h)) p.push(`hosts: ${h.slice(0, 80)} is not a host name`);
      else if (!way.hosts?.includes(h)) p.push(`hosts: ${h} is not a host of ${t.id} (${(way.hosts ?? []).join(", ")})`);
    }
  } else if (LINK_FLOWS.includes(flow)) p.push(`hosts are required for the ${flow} flow: the hosts its link may point at (${(way.hosts ?? []).join(", ")})`);
  return p;
}

// ------------------------------------------------------------------------------------------------ reading output

const ESC = /\u001b\][^\u0007\u001b]*(?:\u0007|\u001b\\)|\u001b\[[0-9;?]*[A-Za-z]|\u001b[()][A-Za-z0-9]|[\u0000-\u0008\u000b-\u001f\u007f]/g;
/** A program's output without terminal escapes (colours, OSC 8 links, cursor moves) and control characters. */
export const plainText = (s: string) => String(s).replace(ESC, "");

/**
 * The first link of `text` (escapes already removed) that is allowed: https, no user or port, a host of `hosts`, a
 * path of `paths` (exact, or under a prefix ending with "/"), 4096 characters at most, only URL characters.
 * Anything else is never shown to the owner.
 */
export function findLink(text: string, hosts: readonly string[], paths: readonly string[] = []): string | null {
  for (const m of plainText(text).matchAll(/https:\/\/[A-Za-z0-9\-._~:/?#[\]@!$&'()*+,;=%]+/g)) {
    const raw = m[0].replace(/[.,;:)\]'!]+$/, "");
    if (isAllowedLink(raw, hosts, paths)) return raw;
  }
  return null;
}

export function isAllowedLink(raw: string, hosts: readonly string[], paths: readonly string[] = []): boolean {
  if (raw.length > 4096 || !/^https:\/\/[A-Za-z0-9\-._~:/?#[\]@!$&'()*+,;=%]+$/.test(raw)) return false;
  let u: URL;
  try { u = new URL(raw); } catch { return false; }
  if (u.protocol !== "https:" || u.username || u.password || u.port) return false;
  if (!hosts.includes(u.hostname)) return false;
  if (paths.length && !paths.some(p => (p.endsWith("/") ? u.pathname.startsWith(p) : u.pathname === p))) return false;
  return true;
}

/** The device code of `text`: the first word that has the tool's shape. */
export function findDeviceCode(text: string, pattern: string): string | null {
  const rx = new RegExp(pattern);
  for (const w of plainText(text).split(/[\s:]+/)) if (w.length <= 32 && rx.test(w)) return w;
  return null;
}

/** The key of a problem line about a pasted code (the program still waits), or null. */
export function codeProblem(line: string, problems: Readonly<Record<string, string>> = {}): string | null {
  const s = plainText(line);
  for (const [k, piece] of Object.entries(problems)) if (s.includes(piece)) return k;
  return null;
}
