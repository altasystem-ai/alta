// Fake `openclaw gateway call web.login.start|web.login.wait --admin --json --params <json>`: WhatsApp's QR login, in
// the shapes of the plugin's login-qr (@openclaw/whatsapp 2026.12.12): start → { qrDataUrl, sessionKey, message },
// wait → { connected: true } once scanned, else { qrDataUrl } when the QR was renewed (`currentQrDataUrl` differs),
// { code: "qr-expired" } or { code: "wait-timeout" }. State in $ALTA_USER_HOME/.fake-openclaw-walogin.json.
//   FAKE_OPENCLAW_WA_SCAN=<n>    the phone scans on the n-th wait (default 2: the first wait sees a renewed QR)
//   FAKE_OPENCLAW_WA_EXPIRE=1    the first wait answers qr-expired (a new start follows)
//   FAKE_OPENCLAW_WA_NOQR=1      start never gives a QR (the Gateway's error, exit 1)
//   FAKE_OPENCLAW_WA_WAIT_MS=<ms> each wait takes that long (a page has the time to show the QR)
// Without the plugin (../commands/plugins.mjs) the Gateway has no web login provider. Linked: the channel's default account.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { installed as plugins } from "../commands/plugins.mjs";

// A 1×1 PNG, a different pixel for each QR (the bytes only need to be a PNG data URL).
const PNG = n => "data:image/png;base64," + Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, n & 0xff]).toString("base64").replace(/=+$/, "") + "AAAA";
const file = env => join(env.ALTA_USER_HOME ?? "/nonexistent", ".fake-openclaw-walogin.json");
const read = env => { try { return JSON.parse(readFileSync(file(env), "utf8")); } catch { return { qr: 0, waits: 0, starts: 0 }; } };
const write = (env, s) => { try { writeFileSync(file(env), JSON.stringify(s)); } catch {} };
const opt = (argv, name) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };

function link(env) {
  const f = join(env.ALTA_USER_HOME ?? "/nonexistent", ".fake-openclaw-channels.json");
  let s = {};
  try { if (existsSync(f)) s = JSON.parse(readFileSync(f, "utf8")); } catch {}
  s.whatsapp = [...new Set([...(s.whatsapp ?? []), "default"])];
  try { writeFileSync(f, JSON.stringify(s)); writeFileSync(join(env.ALTA_USER_HOME ?? "/nonexistent", ".fake-openclaw-walinked"), "1"); } catch {}
}

export async function webLogin({ argv, env }) {
  const method = argv[1];
  if (method !== "web.login.start" && method !== "web.login.wait") return { code: 2, stderr: "only web.login.start and web.login.wait are faked\n" };
  if (!argv.includes("--json")) return { code: 2, stderr: "fake openclaw: gateway call without --json\n" };
  let params;
  try { params = JSON.parse(opt(argv, "--params") ?? "{}"); } catch { return { code: 1, stderr: "Error: --params must be valid JSON\n" }; }
  if (params.channel !== "whatsapp") return { code: 1, stderr: "Error: web login provider is not available\n" };
  if (!plugins(env).includes("whatsapp")) return { code: 1, stderr: "Error: web login provider is not available. Install the WhatsApp plugin.\n" };
  const s = read(env);
  if (method === "web.login.start") {
    // FAKE_OPENCLAW_WA_BUSY=<n>: the first n starts are refused as the real Gateway does while it applies a config
    // change (JSON on standard output, exit 1); "stuck": every start, until `gateway restart` ran.
    const stuck = env.FAKE_OPENCLAW_WA_BUSY === "stuck" && !existsSync(join(env.ALTA_USER_HOME ?? "/nonexistent", ".fake-openclaw-restarted"));
    if (stuck || (s.busy ?? 0) < Number(env.FAKE_OPENCLAW_WA_BUSY || 0)) {
      s.busy = (s.busy ?? 0) + 1; write(env, s);
      return { code: 1, stdout: JSON.stringify({ ok: false, error: { type: "gateway_request_error", code: "UNAVAILABLE", message: "OpenClaw setup is already in progress; try again when it finishes.", details: { code: "SETUP_ADMISSION_BUSY" }, retryable: true } }, null, 2) + "\n" };
    }
    if (env.FAKE_OPENCLAW_WA_NOQR === "1") return { code: 1, stderr: "Error: Failed to get QR: Error: Timed out waiting for WhatsApp QR\n" };
    s.starts++;
    if (!s.active || params.force) { s.qr++; s.active = true; }
    write(env, s);
    return { stdout: JSON.stringify({ qrDataUrl: PNG(s.qr), sessionKey: "fake-login", message: "Scan this QR in WhatsApp → Linked Devices." }, null, 2) + "\n" };
  }
  if (!s.active) return { stdout: JSON.stringify({ connected: false, code: "qr-expired", message: "No active WhatsApp login in progress." }) + "\n" };
  if (Number(env.FAKE_OPENCLAW_WA_WAIT_MS) > 0) await sleep(Math.min(10000, Number(env.FAKE_OPENCLAW_WA_WAIT_MS)));
  s.waits++;
  if (env.FAKE_OPENCLAW_WA_EXPIRE === "1" && !s.expired) { s.expired = true; s.active = false; write(env, s); return { stdout: JSON.stringify({ connected: false, code: "qr-expired", message: "The login QR expired." }) + "\n" }; }
  if (s.waits >= Number(env.FAKE_OPENCLAW_WA_SCAN ?? 2)) {
    s.active = false; write(env, s); link(env);
    return { stdout: JSON.stringify({ connected: true, message: "✅ Linked! WhatsApp is ready." }) + "\n" };
  }
  s.qr++; write(env, s);
  if (params.currentQrDataUrl && params.currentQrDataUrl !== PNG(s.qr)) return { stdout: JSON.stringify({ connected: false, message: "QR refreshed.", qrDataUrl: PNG(s.qr) }) + "\n" };
  return { stdout: JSON.stringify({ connected: false, code: "wait-timeout", message: "Still waiting for the QR scan." }) + "\n" };
}
