// This machine went through the fresh start: a previous OpenClaw + Alta OS install was set aside, or none was found
// (engine/STEPS.md §7, the rule of `alta-fresh-start check`, kept equal by tests/exec-fresh-start.test.ts). Read only,
// files only, no program run, nothing opened but the marker.
//
// Passes only when the marker ~/.local/state/alta/fresh-start.json says done: written by `setup.fresh-start` after it
// set an install aside (its backup folder then holds a manifest.json), or, on a machine with no previous install, the
// clean-start note the first part of the install writes before anything else (`clean: true`, no backup: the base on a
// Mac, `machine` on a hosted machine; `alta-fresh-start mark`). It stays passed once the new install recreates
// OpenClaw's home. Without it: fails when an install is active (an install LaunchAgent file: ai.altasystem.*,
// ai.openclaw.*, com.gbrain.autopilot; OpenClaw state in its home (alta-runtime §2.3: ~/.openclaw, or
// ~/.openclaw-<profile> with the server's runtime profile), anything but its `bin`;
// ~/.config/alta/system.toml, unless it holds nothing but the machine's name the server writes; a part marker in ~/.local/state/alta/steps), so the fresh start is offered first;
// `unverifiable` on a clean machine not noted yet. The result never names a path of the backup.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { HOME } from "../lib/paths.mjs";
import { onlyTarget, systemTomlPath } from "../lib/target.mjs";
import { manifestOf } from "../runtimes/manifests.mjs";
import { runtimeHome } from "../../runtimes/lib/home.mjs";

const LABEL = /^(ai\.altasystem\.[A-Za-z0-9._-]+|ai\.openclaw\.[A-Za-z0-9._-]+|com\.gbrain\.autopilot)\.plist$/;
const list = d => { try { return readdirSync(d); } catch { return []; } };
const expand = (home, p) => (p.startsWith("~/") ? join(home, p.slice(2)) : p);

/** The marker, when it says done and its backup is there; else null. */
export function freshMarker(home) {
  let m = null;
  try { m = JSON.parse(readFileSync(join(home, ".local", "state", "alta", "fresh-start.json"), "utf8")); } catch { return null; }
  if (m?.schema !== "alta.fresh-start/1" || m.status !== "done") return null;
  // The clean-start note of the first part that writes (the base, or `machine`): nothing was set aside.
  if (m.clean === true && m.backup === undefined) return m;
  if (typeof m.backup !== "string") return null;
  return existsSync(join(expand(home, m.backup), "manifest.json")) ? m : null;
}

/** A system.toml that is a sign of an install: there, and more than the machine's name the server writes. */
function installConfig(home) {
  const p = systemTomlPath(home);
  if (!existsSync(p)) return false;
  try { return !onlyTarget(readFileSync(p, "utf8")); } catch { return true; }
}

/** The signs of an install that runs, or would be taken for applied: words, never a value read from a file. */
export function activeInstall(home) {
  const signs = list(join(home, "Library", "LaunchAgents")).filter(n => LABEL.test(n)).map(n => `LaunchAgent ${n.replace(/\.plist$/, "")}`);
  const oc = runtimeHome(manifestOf("openclaw"), undefined, home);
  if (list(oc.home).some(n => n !== "bin" && n !== ".DS_Store")) signs.push(`OpenClaw state in ${oc.shown}`);
  if (installConfig(home)) signs.push("~/.config/alta/system.toml");
  if (list(join(home, ".local", "state", "alta", "steps")).some(n => n.endsWith(".json"))) signs.push("applied parts in ~/.local/state/alta/steps");
  return signs.sort();
}

export default async function fresh(_k, env, via = "") {
  const home = env?.home ?? HOME;
  const m = freshMarker(home);
  if (m) {
    const at = typeof m.at === "string" && /^\d{4}-\d{2}-\d{2}/.test(m.at) ? m.at.slice(0, 10) : null;
    if (m.clean === true && m.backup === undefined) return { status: "pass", detail: `this machine was clean when its install began${at ? ` (${at})` : ""}${via}` };
    return { status: "pass", detail: `the previous install was set aside${at ? ` (${at})` : ""}${via}` };
  }
  const signs = activeInstall(home);
  // Clean, not noted yet (the base, or `machine` on a hosted machine, notes it before it writes anything): never a pass,
  // never a failure either, so the fresh start is not offered first to a new machine.
  if (!signs.length) return { status: "unverifiable", detail: `no previous install; this machine is not marked clean yet: the first part of the install marks it${via}` };
  return { status: "fail", detail: `a previous install is active: ${signs.slice(0, 4).join(", ")}${signs.length > 4 ? "…" : ""}${via}` };
}
