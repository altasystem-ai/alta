// This machine went through the fresh start: a previous OpenClaw + Alta OS install was set aside, or none was found
// (engine/STEPS.md §7, the rule of `alta-fresh-start check`, kept equal by tests/exec-fresh-start.test.ts). Read only,
// files only, no program run, nothing opened but the marker.
//
// Passes only when the marker ~/.local/state/alta/fresh-start.json says done and its backup folder holds a
// manifest.json: written by `setup.fresh-start` after it set an install aside, and also on a machine that never had
// one (the run then writes only the marker). It stays passed once a new install recreates ~/.openclaw. Without the
// marker it fails, saying either what is active (an install LaunchAgent file: ai.altasystem.*, ai.openclaw.*,
// com.gbrain.autopilot; OpenClaw state in ~/.openclaw, anything but its `bin`; ~/.config/alta/system.toml; a part
// marker in ~/.local/state/alta/steps) or that the machine is clean but not marked yet: unmarked, that machine's own
// new install would later read as a previous one. The result never names a path of the backup.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { HOME } from "../lib/paths.mjs";

const LABEL = /^(ai\.altasystem\.[A-Za-z0-9._-]+|ai\.openclaw\.[A-Za-z0-9._-]+|com\.gbrain\.autopilot)\.plist$/;
const list = d => { try { return readdirSync(d); } catch { return []; } };
const expand = (home, p) => (p.startsWith("~/") ? join(home, p.slice(2)) : p);

/** The marker, when it says done and its backup is there; else null. */
export function freshMarker(home) {
  let m = null;
  try { m = JSON.parse(readFileSync(join(home, ".local", "state", "alta", "fresh-start.json"), "utf8")); } catch { return null; }
  if (m?.schema !== "alta.fresh-start/1" || m.status !== "done" || typeof m.backup !== "string") return null;
  return existsSync(join(expand(home, m.backup), "manifest.json")) ? m : null;
}

/** The signs of an install that runs, or would be taken for applied: words, never a value read from a file. */
export function activeInstall(home) {
  const signs = list(join(home, "Library", "LaunchAgents")).filter(n => LABEL.test(n)).map(n => `LaunchAgent ${n.replace(/\.plist$/, "")}`);
  if (list(join(home, ".openclaw")).some(n => n !== "bin" && n !== ".DS_Store")) signs.push("OpenClaw state in ~/.openclaw");
  if (existsSync(join(home, ".config", "alta", "system.toml"))) signs.push("~/.config/alta/system.toml");
  if (list(join(home, ".local", "state", "alta", "steps")).some(n => n.endsWith(".json"))) signs.push("applied parts in ~/.local/state/alta/steps");
  return signs.sort();
}

export default async function fresh(_k, env, via = "") {
  const home = env?.home ?? HOME;
  const m = freshMarker(home);
  if (m) {
    const at = typeof m.at === "string" && /^\d{4}-\d{2}-\d{2}/.test(m.at) ? m.at.slice(0, 10) : null;
    return { status: "pass", detail: `the previous install was set aside${at ? ` (${at})` : ""}${via}` };
  }
  const signs = activeInstall(home);
  if (!signs.length) return { status: "fail", detail: `no previous install is active, but this machine is not marked clean yet: the fresh start only writes its marker${via}` };
  return { status: "fail", detail: `a previous install is active: ${signs.slice(0, 4).join(", ")}${signs.length > 4 ? "…" : ""}${via}` };
}
