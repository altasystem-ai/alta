#!/usr/bin/env node
// The test accounts of one developer, connected once and kept in their own Mac's login keychain, so that every real test
// after that signs in by itself. Each developer connects their own: nothing is shared, nothing is in the repository.
//
//   npm run test:accounts                       says what is connected, then asks for each one that is not (a person at
//                                               a terminal; Enter skips one)
//   npm run test:accounts -- --check [--only claude,remarkable] [--json]
//                                               asks each service whether its account still answers; changes nothing.
//                                               Exit 0: all answer · 1: one is missing or refused · 3: one could not be asked
//   npm run test:accounts -- --connect remarkable   that one again, whatever its state
//   npm run test:accounts -- --vm NAME [--only …]   signs a test VM in with the ones it can hold as files
//
//   claude       a year-long token of Claude Code (claude-test-token.sh)
//   remarkable   a pairing of its own of rmapi, never this Mac's: made with a one-time code of my.remarkable.com
//   telegram     the token of a bot made for the tests with @BotFather. Never a bot in use: Telegram gives a bot's
//                messages to one machine at a time
//   google       a sign-in of its own with Google's page, read only (Gmail, Calendar), in a store of its own of gog:
//                this Mac's own Google connection is neither used nor changed. In a VM, once the app installed gog there
//
// A secret goes from the keychain to the service, or to the VM on standard input: never on a screen, in an argument, a
// log or a file of the repository. A driver of the tests reads one with `kept(id)`.
import { execFileSync, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const CLAUDE = join(HERE, "claude-test-token.sh");
const GOOGLE = join(HERE, "..", "..", "modules", "google-tools", "alta-google");
const SSH = process.env.VM_SSH ?? join(process.env.HOME, ".alta-vm-test", "ssh");
const READY = "ready", MISSING = "missing", REFUSED = "refused", UNKNOWN = "not asked";
const service = id => `alta-test-${id}`;

/** An account's secret, from the keychain (base64 there: a keychain prints a text of several lines as hex), or null. */
export function kept(id) {
  const r = spawnSync("security", ["find-generic-password", "-s", service(id), "-a", "alta-vm-test", "-w"], { encoding: "utf8" });
  return r.status === 0 && r.stdout.trim() ? Buffer.from(r.stdout.trim(), "base64").toString("utf8") : null;
}
function keep(id, secret) {
  const b64 = Buffer.from(secret, "utf8").toString("base64");
  // On standard input (security -i), so the secret is in no program's arguments.
  execFileSync("security", ["-i"], { input: `add-generic-password -U -s ${service(id)} -a alta-vm-test -l "Alta tests: ${id}" -w "${b64}"\n`, stdio: ["pipe", "ignore", "ignore"] });
  if (kept(id) !== secret) throw new Error("the keychain did not keep it");
}

/** What a person types: not shown on the screen, unless it is no secret (`shown`). */
function typed(question, shown = false) {
  process.stderr.write(question);
  const quiet = on => spawnSync("stty", [on ? "-echo" : "echo"], { stdio: ["inherit", "ignore", "ignore"] });
  if (!shown) quiet(true);
  try { return execFileSync("head", ["-n", "1"], { stdio: ["inherit", "pipe", "ignore"], encoding: "utf8" }).trim(); }
  finally { if (!shown) { quiet(false); process.stderr.write("\n"); } }
}

const rmapi = () => [join(process.env.HOME, ".local", "bin", "rmapi"), "/opt/homebrew/bin/rmapi", "/usr/local/bin/rmapi"].find(existsSync)
  ?? (spawnSync("which", ["rmapi"], { encoding: "utf8" }).stdout.trim() || null);
/** rmapi with a pairing file of its own (RMAPI_CONFIG), so this Mac's own pairing is neither used nor changed. */
function withRmapi(conf, args, input) {
  const dir = mkdtempSync(join(tmpdir(), "alta-rmapi-")), file = join(dir, "rmapi.conf");
  try {
    if (conf) writeFileSync(file, conf, { mode: 0o600 });
    const r = spawnSync(rmapi(), args, { env: { ...process.env, RMAPI_CONFIG: file }, input: input ?? "", encoding: "utf8", timeout: 120_000 });
    return { ok: r.status === 0, out: `${r.stdout ?? ""}${r.stderr ?? ""}`, conf: existsSync(file) ? readFileSync(file, "utf8") : null };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
const NETWORK = /timed? ?out|no such host|network|connection (refused|reset)|unreachable|50[0-9]/i;
const NO_RMAPI = "rmapi is not on this Mac (Alta OS installs it with the reMarkable; or github.com/ddvk/rmapi, release v0.0.35, in ~/.local/bin)";

const gog = () => spawnSync("which", ["gog"], { encoding: "utf8" }).stdout.trim() || (["/opt/homebrew/bin/gog", "/usr/local/bin/gog"].find(existsSync) ?? null);
const NO_GOG = "gog is not on this Mac (brew install gogcli)";
/** Work with a gog of its own: its settings, its client and its tokens in a folder deleted afterwards, never the keychain. */
function withGog(work) {
  const dir = mkdtempSync(join(tmpdir(), "alta-gog-"));
  const env = { ...process.env, XDG_CONFIG_HOME: dir, GOG_HOME: join(dir, "gog"), GOG_KEYRING_BACKEND: "file", GOG_KEYRING_PASSWORD: randomBytes(24).toString("hex"), ALTA_GOG: gog() };
  const run = (args, input = "") => {
    const r = spawnSync(gog(), ["--no-input", "--color", "never", ...args], { env, input, encoding: "utf8", timeout: 120_000 });
    return { ok: r.status === 0, out: r.stdout ?? "", said: `${r.stdout ?? ""}${r.stderr ?? ""}` };
  };
  try { return work({ dir, env, run }); } finally { rmSync(dir, { recursive: true, force: true }); }
}

async function bot(token) {
  // Telegram takes the token in the address: an error is said in our words, never with the address.
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/getMe`, { signal: AbortSignal.timeout(20_000) });
    const j = await r.json();
    return j.ok ? { state: READY, says: `@${j.result.username}` } : r.status >= 500 || r.status === 429 ? { state: UNKNOWN, says: "Telegram did not answer" } : { state: REFUSED, says: "Telegram refuses the bot's token" };
  } catch { return { state: UNKNOWN, says: "Telegram could not be reached" }; }
}

export const ACCOUNTS = {
  claude: {
    label: "Claude",
    async check() {
      const r = spawnSync("zsh", [CLAUDE, "--check"], { encoding: "utf8" });
      const says = r.stdout.trim().split("\n")[0] ?? "";
      return r.status === 0 ? { state: READY } : r.status === 3 ? { state: UNKNOWN, says } : { state: says.startsWith("No ") ? MISSING : REFUSED, says };
    },
    async connect() { return spawnSync("zsh", [CLAUDE, "--renew"], { stdio: "inherit" }).status === 0; },
    toVm: vm => execFileSync("zsh", [CLAUDE, "--vm", vm], { stdio: ["ignore", "ignore", "inherit"] }),
  },
  remarkable: {
    label: "reMarkable",
    async check() {
      const conf = kept("remarkable");
      if (!conf) return { state: MISSING };
      if (!rmapi()) return { state: UNKNOWN, says: NO_RMAPI };
      const r = withRmapi(conf, ["account"]);
      return r.ok && /^User: /m.test(r.out) ? { state: READY } : NETWORK.test(r.out) ? { state: UNKNOWN, says: "the reMarkable cloud did not answer" } : { state: REFUSED, says: "the reMarkable cloud refuses the pairing" };
    },
    async connect() {
      if (!rmapi()) { console.log(NO_RMAPI); return false; }
      const code = typed("reMarkable: the one-time code of https://my.remarkable.com/device/desktop/connect (Enter: skip): ");
      if (!code) return false;
      const r = withRmapi(null, ["ls", "/"], `${code}\n`);
      if (!r.ok || !r.conf) { console.log("The code was not accepted (a code works once, for a few minutes)."); return false; }
      keep("remarkable", r.conf);
      return true;
    },
    // Where rmapi keeps its pairing on macOS: the app finds the tablet already paired.
    toVm: vm => execFileSync(SSH, [vm, 'umask 077; d="$HOME/Library/Application Support/rmapi"; mkdir -p "$d" && cat > "$d/rmapi.conf"'], { input: kept("remarkable"), stdio: ["pipe", "ignore", "inherit"] }),
  },
  telegram: {
    label: "Telegram",
    async check() { const t = kept("telegram"); return t ? bot(t) : { state: MISSING }; },
    async connect() {
      const token = typed("Telegram: the token of a bot made for the tests with @BotFather, never one in use (Enter: skip): ");
      if (!token) return false;
      const r = /^\d{5,}:[A-Za-z0-9_-]{30,}$/.test(token) ? await bot(token) : { state: REFUSED, says: "this is not a bot token" };
      if (r.state !== READY) { console.log(r.says); return false; }
      keep("telegram", token);
      return true;
    },
    // Nothing to put in place: the test types the token in the app, as a person does.
  },
  google: {
    label: "Google",
    async check() {
      const g = kept("google");
      if (!g) return { state: MISSING };
      if (!gog()) return { state: UNKNOWN, says: NO_GOG };
      const { client, token } = JSON.parse(g);
      return withGog(({ run }) => {
        if (!run(["auth", "credentials", "set", "-"], JSON.stringify(client)).ok || !run(["auth", "tokens", "import", "-"], JSON.stringify(token)).ok) return { state: UNKNOWN, says: "gog did not take the account" };
        const r = run(["auth", "list", "--json", "--check"]);
        let a; try { a = JSON.parse(r.out).accounts?.[0]; } catch { /* said below */ }
        if (a?.valid === true) return { state: READY };
        const why = a ? String(a.error ?? "") : r.said;
        return /invalid_grant|expired or revoked|unauthorized_client|invalid_client/i.test(why) ? { state: REFUSED, says: "Google refuses the sign-in kept" } : { state: UNKNOWN, says: "Google did not answer" };
      });
    },
    async connect() {
      if (!gog()) { console.log(NO_GOG); return false; }
      const email = typed("Google: the address of an account for the tests, its page opens in the browser (Enter: skip): ", true);
      if (!email) return false;
      return withGog(({ dir, env, run }) => {
        if (spawnSync("python3", ["-I", GOOGLE, "connect", "--email", email], { env, stdio: "inherit" }).status !== 0) return false;
        const own = [env.ALTA_GOOGLE_CLIENT, join(dir, "alta", "google", "client.json")].find(f => f && existsSync(f)), out = join(dir, "token.json");
        if (!own || !run(["auth", "tokens", "export", email, "--out", out]).ok) { console.log("gog did not give the sign-in back."); return false; }
        keep("google", JSON.stringify({ client: { installed: JSON.parse(readFileSync(own, "utf8")).installed }, token: JSON.parse(readFileSync(out, "utf8")) }));
        return true;
      });
    },
    // In the VM's own keychain, as gog keeps it there; `admin` is the password of the blank images, no secret. The app
    // brings gog with its Google chart: before that there is nothing to sign in.
    toVm: vm => {
      const { client, token } = JSON.parse(kept("google"));
      const r = spawnSync(SSH, [vm, `PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"; command -v gog >/dev/null || exit 9; security unlock-keychain -p admin; IFS= read -r c; IFS= read -r t; printf '%s' "$c" | gog --no-input auth credentials set - && printf '%s' "$t" | gog --no-input auth tokens import -`],
        { input: `${JSON.stringify(client)}\n${JSON.stringify(token)}\n`, stdio: ["pipe", "ignore", "ignore"] });
      if (r.status === 9) return "gog is not installed there yet";
      if (r.status !== 0) throw new Error(`Google: ${vm} did not take the account`);
    },
  },
};

async function main(argv) {
  const has = f => argv.includes(f), value = f => { const i = argv.indexOf(f); return i < 0 ? undefined : argv[i + 1]; };
  const flags = ["--check", "--json", "--only", "--connect", "--vm"];
  const ids = (value("--connect") ?? value("--only") ?? Object.keys(ACCOUNTS).join(",")).split(",");
  const bad = argv.find((a, i) => !flags.includes(a) && !["--only", "--connect", "--vm"].includes(argv[i - 1])) ?? ids.find(id => !Object.hasOwn(ACCOUNTS, id));
  if (bad !== undefined || (has("--vm") && !value("--vm"))) { console.error(`unknown: ${bad ?? "--vm without a name"} (accounts: ${Object.keys(ACCOUNTS).join(", ")})`); return 2; }

  if (has("--vm")) {
    for (const id of ids) {
      if (!ACCOUNTS[id].toVm) continue;
      if (id !== "claude" && !kept(id)) { console.log(`${ACCOUNTS[id].label}: ${MISSING}, not signed in`); if (has("--only")) return 1; continue; }
      const not = ACCOUNTS[id].toVm(value("--vm"));
      if (typeof not === "string") { console.log(`${ACCOUNTS[id].label}: not signed in (${not})`); if (has("--only")) return 1; continue; }
      console.log(`${ACCOUNTS[id].label}: signed in on ${value("--vm")}`);
    }
    return 0;
  }

  const report = {};
  for (const id of ids) {
    let s = has("--connect") ? { state: REFUSED } : await ACCOUNTS[id].check();
    if (!has("--check") && [MISSING, REFUSED].includes(s.state)) {
      if (!process.stdin.isTTY) s = { ...s, says: `${s.says ? `${s.says}; ` : ""}a person connects it at a terminal: npm run test:accounts -- --connect ${id}` };
      else if (await ACCOUNTS[id].connect()) s = await ACCOUNTS[id].check();
    }
    report[id] = s;
    if (!has("--json")) console.log(`${ACCOUNTS[id].label}: ${s.state}${s.says ? ` (${s.says})` : ""}`);
  }
  if (has("--json")) console.log(JSON.stringify(report));
  const states = Object.values(report).map(s => s.state);
  return states.some(s => s === MISSING || s === REFUSED) ? 1 : states.includes(UNKNOWN) ? 3 : 0;
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main(process.argv.slice(2));
