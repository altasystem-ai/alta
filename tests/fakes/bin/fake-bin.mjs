// A fake program for the tests (claude, codex, gh, brew, git, python3.13): logs the call, prints a version, succeeds.
// FAKE_<BIN>_FAIL and FAKE_<BIN>_DELAY_MS work as for the fake openclaw (../lib/fake.mjs). A lot that needs a real
// behaviour adds its own fake next to these (e.g. tests/fakes/bin/alta-bootstrap, lot D1).
//
// Sign-in, as the real tools do it, with a state file in the test home ($ALTA_USER_HOME), never a token:
//   claude auth status [--json]   {"loggedIn": true|false, "authMethod": …} from $ALTA_USER_HOME/.fake-claude-login
//   claude auth login             in a Terminal window (no $BROWSER): creates that file at once (the player signed in);
//                                 with .fake-claude-login-skip, ends without it (the window closed before signing in).
//                                 Run by the server with $BROWSER set (the in-page flow), it plays Claude Code 2.1:
//                                 "If the browser didn't open, visit:" and an OSC 8 link to https://claude.ai/oauth/
//                                 authorize?…, then "Paste code here if prompted > ", and reads lines on stdin:
//                                   good-code#fake-state  → signed in, "Login successful.", exit 0
//                                   a line without "#"    → "That doesn't look like the full code…" and waits again
//                                   any other code        → "Couldn't log in: Invalid authorization code", exit 1
//                                 $ALTA_USER_HOME/.fake-claude-link-host: the host of the link it prints (a wrong one).
//   codex login status            exit 0 when $ALTA_USER_HOME/.fake-codex-login exists, else 1
//   codex login                   creates that file
//   codex login --device-auth     prints https://auth.openai.com/codex/device and the code ABCD-12345 (with colours),
//                                 waits FAKE_CODEX_DEVICE_MS (default 1500), then signs in; with
//                                 .fake-codex-device-deny it fails as an expired code does
//   codex login --with-api-key    reads the key on stdin: one starting "sk-fake-good" signs in, else exit 1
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
// Every call is logged with its argv, never what came on stdin.

import { cpSync, existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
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
  if (argv[0] !== "-C") return;
  const [, dir, cmd, ...rest] = argv;
  if (cmd === "checkout") { writeFileSync(join(dir, ".fake-git-head"), rest.at(-1) + "\n"); process.exit(0); }
  if (cmd === "rev-parse" && rest[0] === "HEAD") { out((read(join(dir, ".fake-git-head")).trim() || "0".repeat(40)) + "\n"); process.exit(0); }
  if (cmd === "rev-parse" && rest.includes("--abbrev-ref")) { out("main\n"); process.exit(0); }
  if (cmd === "config" && rest[0] === "core.hooksPath" && rest[1]) { writeFileSync(join(dir, ".git", "fake-hooksPath"), rest[1] + "\n"); process.exit(0); }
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
