// A fake program for the tests (claude, codex, gh, brew, git, python3.13): logs the call, prints a version, succeeds.
// FAKE_<BIN>_FAIL and FAKE_<BIN>_DELAY_MS work as for the fake openclaw (../lib/fake.mjs). A lot that needs a real
// behaviour adds its own fake next to these (e.g. tests/fakes/bin/alta-bootstrap, lot D1).
//
// Sign-in, as the real tools do it, with a state file in the test home ($ALTA_USER_HOME), never a token:
//   claude auth status [--json]   {"loggedIn": true|false, "authMethod": …} from $ALTA_USER_HOME/.fake-claude-login
//   claude auth logout            removes that file
//   claude auth login             in a Terminal window (no $BROWSER): creates that file at once (the player signed in);
//                                 with .fake-claude-login-skip, ends without it (the window closed before signing in).
//                                 Run by the server with $BROWSER set (the in-page flow), it plays Claude Code 2.1:
//                                 "If the browser didn't open, visit:" and an OSC 8 link to https://claude.ai/oauth/
//                                 authorize?…, then "Paste code here if prompted > ", and reads lines on stdin:
//                                   good-code#fake-state  → signed in, "Login successful.", exit 0
//                                   a line without "#"    → "That doesn't look like the full code…" and waits again
//                                   any other code        → "Couldn't log in: Invalid authorization code", exit 1
//                                 $ALTA_USER_HOME/.fake-claude-link-host: the host of the link it prints (a wrong one).
//   claude -p --output-format json …   a headless run of a project's team (server/exec/project-run.mjs): reads the
//                                 request on stdin (never on argv), writes TEAM-NOTES.md in its working directory with
//                                 the request's first line, and prints one JSON object as Claude Code 2.1 does
//                                 ({ type: "result", subtype, is_error, result, num_turns, session_id,
//                                 permission_denials }). Its result names the working directory by its full path (the
//                                 server takes it out). A request that says "interview" ends on the team's question;
//                                 one that says "crash" prints nothing and exits 1; "max-turns" ends as error_max_turns.
//                                 The size of stdin and the working directory go in the journal, never stdin itself.
//   claude -p … "… the single word OK"   "OK"; with .fake-claude-refused (a payment past due), its refusal, exit 1
//   claude -p … --safe-mode …     a question with no tool (runtimes/openclaw/lib/judge.mjs), read on stdin: one word, from
//                                 .fake-claude-says (default "yes"); with .fake-claude-refused, its refusal, exit 1
//   codex login status            exit 0 when $ALTA_USER_HOME/.fake-codex-login exists, else 1
//   codex login                   creates that file
//   codex login --device-auth     prints https://auth.openai.com/codex/device and the code ABCD-12345 (with colours),
//                                 waits FAKE_CODEX_DEVICE_MS (default 1500), then signs in; with
//                                 .fake-codex-device-deny it fails as an expired code does
//   codex login --with-api-key    reads the key on stdin: one starting "sk-fake-good" signs in, else exit 1
//   agy -p "…word OK"             "OK", or refused when the home holds .fake-agy-refused
//   agy login --status            exit 0 when $ALTA_USER_HOME/.fake-agy-login exists, else 1 (Antigravity CLI)
//   agy login --no-browser        prints a Google sign-in link (https://accounts.google.com/o/oauth2/auth?…), asks
//                                 for the authorization code, reads one line on stdin: "4/fake-good…" signs in, exit 0;
//                                 any other code: "Error: invalid authorization code", exit 1
//   agy login                     creates that file (its own browser flow, in a Terminal window)
//   codex exec … "…word OK"        "OK", or refused when the home holds .fake-codex-refused (the prompt is echoed on stderr)
//   gh api user …                 the account's login, or a 401 when the home holds .fake-gh-refused
//   gh auth status …              exit 0 when $ALTA_USER_HOME/.fake-gh-login exists
//   gh auth login … --web         "First copy your one-time code: WXYZ-1234", "Open this URL to continue in your web
//                                 browser: https://github.com/login/device", waits FAKE_GH_DEVICE_MS, signs in
//   gh auth login … --with-token  reads the token on stdin: one starting "gho_fake_good" signs in, else exit 1
//   git clone … <src> <dst>       copies <src> when it is a local folder (the fake kit), else "repository not found":
//                                 no fake ever reaches the network
//   git -C <dir> checkout … <c>   notes <c> as <dir>'s head (.fake-git-head); `rev-parse HEAD` prints it
//   git -C <dir> config core.hooksPath <v>   writes <v> into <dir>/.git/fake-hooksPath
//   git -C <dir> rev-parse --abbrev-ref HEAD | log … | status --porcelain   "main", the lines of <dir>/.git/fake-log,
//                                 the lines of <dir>/.git/fake-status
//   git [-c k=v]… -C <dir> rev-parse --abbrev-ref HEAD | symbolic-ref … | rev-parse --verify … | merge-base … |
//       diff --numstat -z … <base> | diff … <base> -- <file>
//                                 a session's folder (server/sessions/git.mjs): <dir>/.git/fake-branch, fake-default,
//                                 fake-numstat and fake-patch-<file> (see fakeGit below)
// Every call is logged with its argv, never what came on stdin.

import { cpSync, existsSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { delayOf, fails, logCall, readStdin, sleep } from "../lib/fake.mjs";

const state = bin => (process.env.ALTA_USER_HOME ? join(process.env.ALTA_USER_HOME, `.fake-${bin}-login`) : null);
const home = f => (process.env.ALTA_USER_HOME ? join(process.env.ALTA_USER_HOME, f) : null);
const has = f => { const p = home(f); return !!p && existsSync(p); };
const out = s => process.stdout.write(s);
const err = s => process.stderr.write(s);
const signIn = bin => { const f = state(bin); if (f) writeFileSync(f, "signed in\n"); };

/** Claude Code's in-page sign-in: a link, a prompt, and the code read on stdin. */
async function claudePaste() {
  const hostFile = home(".fake-claude-link-host");
  const host = hostFile && existsSync(hostFile) ? readFileSync(hostFile, "utf8").trim() : "claude.ai";
  const url = `https://${host}/oauth/authorize?code=true&client_id=fake&response_type=code&state=fake-state`;
  out("Opening browser to sign in…\n");
  out(`If the browser didn't open, visit:\n\u001b]8;;${url}\u0007${url}\u001b]8;;\u0007\n`);
  out("Paste code here if prompted > ");
  const rl = createInterface({ input: process.stdin });
  for await (const line of rl) {
    const t = line.trim();
    if (!t.includes("#")) { err("That doesn't look like the full code. Copy all of it, including the # in the middle.\n"); continue; }
    if (t === "good-code#fake-state") { signIn("claude"); out("Login successful.\n"); process.exit(0); }
    err("Couldn't log in: Invalid authorization code\n");
    process.exit(1);
  }
  err("Couldn't log in: Input ended before a code was pasted. Sign in again and paste the code shown.\n");
  process.exit(1);
}

/** Claude Code's headless run (`claude -p`), the prompt read on stdin; one short question in argv is answered "OK". */
async function claudeHeadless(argv) {
  if (/single word OK/.test(argv.at(-1) ?? "")) {
    if (!has(".fake-claude-refused")) { out("OK\n"); process.exit(0); }
    out("Claude Code can't use your Claude subscription, usually because a payment is past due\n");
    process.exit(1);
  }
  const request = await readStdin();
  if (argv.includes("--safe-mode")) {
    logCall("claude-judge", argv, { bytes: Buffer.byteLength(request), cwd: process.cwd(), given: Object.keys(process.env).filter(k => /^(ANTHROPIC|CLAUDE)/.test(k)) });
    if (has(".fake-claude-refused")) { out("You've hit your session limit · resets 3am\n"); process.exit(1); }
    out(`${has(".fake-claude-says") ? readFileSync(home(".fake-claude-says"), "utf8").trim() : "yes"}\n`);
    process.exit(0);
  }
  logCall("claude-stdin", [], { bytes: Buffer.byteLength(request), cwd: process.cwd(), flags: argv.filter(a => a.startsWith("--")), session: Object.keys(process.env).filter(k => /^(CLAUDECODE|CLAUDE_CODE_)/.test(k)) });
  if (!request.trim()) { err("Error: Input must be provided either through stdin or as a prompt argument when using --print\n"); process.exit(1); }
  if (/crash/.test(request)) { err("fake claude: crashed\n"); process.exit(1); }
  const first = request.split("\n").find(l => l.trim()) ?? "";
  writeFileSync(join(process.cwd(), "TEAM-NOTES.md"), `# Notes of the team\n\nAsked: ${first.trim()}\n`);
  const done = (subtype, result) => {
    out(JSON.stringify({ type: "result", subtype, is_error: subtype !== "success", duration_ms: 1234, num_turns: 3, result, session_id: "0f0e0d0c-1111-2222-3333-444455556666", total_cost_usd: 0.01, permission_denials: [{ tool_name: "Bash" }] }) + "\n");
    process.exit(subtype === "success" ? 0 : 1);
  };
  if (/max-turns/.test(request)) return done("error_max_turns", "");
  if (/interview/.test(request)) return done("success", `I read the request. Before I delegate, the launch interview is not done (${process.cwd()}/agents-structure/knowledge/vision.md is empty).\n\nWhat is the vision of the project?`);
  return done("success", `Done. The notes are in ${process.cwd()}/TEAM-NOTES.md, and the team reviewed them.`);
}

/** The few git commands the kits of projects use (server/projects/kits.mjs, server/alta-mcp/tools/projects.mjs). */
function fakeGit(argv) {
  const read = f => { try { return readFileSync(f, "utf8"); } catch { return ""; } };
  if (argv[0] === "clone") {
    const [src, dst] = argv.filter(a => !a.startsWith("-")).slice(-2);
    let dir = false;
    try { dir = statSync(src).isDirectory(); } catch {}
    if (!dir) { err(`fatal: repository '${src}' not found\n`); process.exit(128); }
    cpSync(src, dst, { recursive: true });
    process.exit(0);
  }
  // `-c <name>=<value>` before the command: git's own options of one call, nothing to play.
  while (argv[0] === "-c" && argv.length > 2) argv = argv.slice(2);
  if (argv[0] !== "-C") return;
  const dir = argv[1];
  argv = argv.slice(2);
  while (argv[0] === "-c" && argv.length > 2) argv = argv.slice(2);
  const [cmd, ...rest] = argv;
  // A session's folder (server/sessions/git.mjs): the branch of <dir>/.git/fake-branch (else main), the default
  // branch of fake-default (else none known by the remote; `main` and `master` are commits when fake-branch names
  // another branch), one merge base, and the diff against it from fake-numstat (lines "added<TAB>removed<TAB>path")
  // and fake-patch-<path, "/" as "_">. A folder with .git/fake-not-a-repo answers as git does outside a work tree.
  if (existsSync(join(dir, ".git", "fake-not-a-repo")) && ["rev-parse", "symbolic-ref", "merge-base", "diff"].includes(cmd)) { err("fatal: not a git repository\n"); process.exit(128); }
  if (cmd === "symbolic-ref") { const d = read(join(dir, ".git", "fake-default")).trim(); if (!d) process.exit(1); out(`${d}\n`); process.exit(0); }
  if (cmd === "rev-parse" && rest.includes("--verify")) {
    const ref = String(rest.at(-1)).replace(/\^\{commit\}$/, "");
    const known = [read(join(dir, ".git", "fake-default")).trim(), "main"].filter(Boolean);
    if (!known.includes(ref)) process.exit(1);
    out("a".repeat(40) + "\n"); process.exit(0);
  }
  if (cmd === "merge-base") { out("b".repeat(40) + "\n"); process.exit(0); }
  if (cmd === "diff" && rest.includes("--numstat")) { out(read(join(dir, ".git", "fake-numstat")).split("\n").filter(Boolean).map(l => `${l}\0`).join("")); process.exit(0); }
  if (cmd === "diff" && rest.includes("--")) { out(read(join(dir, ".git", `fake-patch-${String(rest.at(-1)).replace(/[^A-Za-z0-9._-]/g, "_")}`))); return; }   // a long patch: the program ends once it is all written
  if (cmd === "rev-parse" && rest.includes("--abbrev-ref") && existsSync(join(dir, ".git", "fake-branch"))) { out(read(join(dir, ".git", "fake-branch")).trim() + "\n"); process.exit(0); }
  if (cmd === "checkout") { writeFileSync(join(dir, ".fake-git-head"), rest.at(-1) + "\n"); process.exit(0); }
  if (cmd === "rev-parse" && rest[0] === "HEAD") { out((read(join(dir, ".fake-git-head")).trim() || "0".repeat(40)) + "\n"); process.exit(0); }
  if (cmd === "rev-parse" && rest.includes("--abbrev-ref")) { out("main\n"); process.exit(0); }
  if (cmd === "config" && rest[0] === "core.hooksPath" && rest[1]) { writeFileSync(join(dir, ".git", "fake-hooksPath"), rest[1] + "\n"); process.exit(0); }
  if (cmd === "config" && rest.includes("--get-regexp")) process.exit(1);   // no key of that name
  if (cmd === "log") { out(read(join(dir, ".git", "fake-log"))); process.exit(0); }
  if (cmd === "status") { out(read(join(dir, ".git", "fake-status"))); process.exit(0); }
}

export async function main(bin) {
  const argv = process.argv.slice(2);
  logCall(bin, argv);
  await sleep(delayOf(bin, argv[0] ?? ""));
  if (fails(bin, argv[0] ?? "")) process.exit(1);
  if (argv.includes("--version") || argv[0] === "version") out(`${bin} 0.0.0-fake\n`);
  const file = state(bin);
  if (bin === "git") fakeGit(argv);
  if (bin === "claude" && argv[0] === "-p") return claudeHeadless(argv);
  if (bin === "claude" && argv[0] === "auth") {
    if (argv[1] === "status") {
      const loggedIn = !!file && existsSync(file);
      out(JSON.stringify({ loggedIn, authMethod: loggedIn ? "claude.ai" : "none", email: loggedIn ? "fake@example.invalid" : null }) + "\n");
      process.exit(loggedIn ? 0 : 1);
    }
    if (argv[1] === "login" && process.env.BROWSER) return claudePaste();
    // $ALTA_USER_HOME/.fake-claude-login-skip: the player closed the window without signing in (the program ends, no file).
    if (argv[1] === "login" && file && existsSync(`${file}-skip`)) process.exit(1);
    if (argv[1] === "login" && file) { writeFileSync(file, "signed in\n"); out("fake claude: signed in\n"); }
    // Claude Code 2.1 `claude auth logout`: the sign-in file gone.
    if (argv[1] === "logout") { if (file && existsSync(file)) rmSync(file); out("Successfully logged out from your Anthropic account.\n"); }
  }
  if (bin === "codex" && argv[0] === "exec") {
    err(`user\n${argv.at(-1)}\n`);
    if (has(".fake-codex-refused")) { err("ERROR: Your access token could not be refreshed. Please sign in again.\n"); process.exit(1); }
    out("OK\n");
  }
  if (bin === "gh" && argv[0] === "api" && argv[1] === "user") {
    if (has(".fake-gh-refused")) { out('{"message":"Bad credentials","status":"401"}'); err("gh: Bad credentials (HTTP 401)\n"); process.exit(1); }
    out("fake-login\n");
  }
  if (bin === "codex" && argv[0] === "login") {
    if (argv[1] === "status") { const ok = !!file && existsSync(file); out(ok ? "Logged in using ChatGPT\n" : "Not logged in\n"); process.exit(ok ? 0 : 1); }
    if (argv[1] === "--device-auth") {
      out("\nWelcome to Codex [v\u001b[90m0.0.0-fake\u001b[0m]\n\u001b[90mOpenAI's command-line coding agent\u001b[0m\n");
      out("\nFollow these steps to sign in with ChatGPT using device code authorization:\n");
      out("\n1. Open this link in your browser and sign in to your account\n   \u001b[94mhttps://auth.openai.com/codex/device\u001b[0m\n");
      out("\n2. Enter this one-time code \u001b[90m(expires in 15 minutes)\u001b[0m\n   \u001b[94mABCD-12345\u001b[0m\n");
      await sleep(Number(process.env.FAKE_CODEX_DEVICE_MS ?? 1500));
      if (has(".fake-codex-device-deny")) { err("Error logging in with device code: device code expired\n"); process.exit(1); }
      signIn("codex"); out("Successfully logged in\n"); process.exit(0);
    }
    if (argv[1] === "--with-api-key") {
      const key = (await readStdin()).trim();
      if (key.startsWith("sk-fake-good")) { signIn("codex"); out("Successfully logged in\n"); process.exit(0); }
      err("Error: the API key was refused\n"); process.exit(1);
    }
    if (file) { writeFileSync(file, "signed in\n"); out("fake codex: signed in\n"); }
  }
  if (bin === "agy" && argv[0] === "-p") {
    if (has(".fake-agy-refused")) { err("Error: this account cannot use Antigravity\n"); process.exit(1); }
    out("OK\n");
  }
  if (bin === "agy" && argv[0] === "login") {
    if (argv[1] === "--status") { const ok = !!file && existsSync(file); out(ok ? "Signed in\n" : "Not signed in\n"); process.exit(ok ? 0 : 1); }
    if (argv[1] === "--no-browser") {
      out("Open this URL in a browser to sign in with Google:\n\n  https://accounts.google.com/o/oauth2/auth?client_id=fake&redirect_uri=urn&response_type=code&scope=openid&state=fake\n\nPaste the authorization code (or full callback URL) and press Enter:\n");
      let code = "";
      for await (const line of createInterface({ input: process.stdin })) { code = line.trim(); break; }
      if (code.startsWith("4/fake-good")) { signIn("agy"); out("Signed in.\n"); process.exit(0); }
      err("Error: token exchange failed: oauth2: \"invalid_grant\" \"Bad Request\"\n"); process.exit(1);
    }
    if (file) { writeFileSync(file, "signed in\n"); out("fake agy: signed in\n"); }
  }
  if (bin === "gh" && argv[0] === "auth") {
    if (argv[1] === "status") { const ok = !!file && existsSync(file); err(ok ? "github.com\n  ✓ Logged in to github.com\n" : "You are not logged into any GitHub hosts.\n"); process.exit(ok ? 0 : 1); }
    if (argv[1] === "login" && argv.includes("--with-token")) {
      const tok = (await readStdin()).trim();
      if (tok.startsWith("gho_fake_good")) { signIn("gh"); process.exit(0); }
      err("error validating token: HTTP 401: Bad credentials\n"); process.exit(1);
    }
    if (argv[1] === "login" && argv.includes("--web")) {
      err("! First copy your one-time code: WXYZ-1234\n");
      err("Open this URL to continue in your web browser: https://github.com/login/device\n");
      await sleep(Number(process.env.FAKE_GH_DEVICE_MS ?? 1500));
      signIn("gh"); err("✓ Authentication complete.\n✓ Logged in as fake\n"); process.exit(0);
    }
  }
}
