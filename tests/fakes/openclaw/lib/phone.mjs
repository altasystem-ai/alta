// A fake Android phone for `openclaw nodes invoke … mobile.ui.observe | mobile.ui.act` (alta-runtime §3.3): a tiny
// state machine of screens, kept in a file of the test's home, so each call of the fake program goes on from the last.
//
//   launcher (com.android.launcher3)   icons: Video (opens the app), Messages (another app)
//   home     (com.example.video)       a button New
//   gallery  (com.example.video)       the videos of the gallery (clip-1, then one per file the fake adb put there,
//                                      video-<n>, its name as description), and a field "Search" that is not the caption
//   caption  (com.example.video)       the caption field, a password field, a button Post (once a caption is typed)
//   profile  (com.example.video)       "Posted: <caption>", the video posted, and the post's link
//   messages (com.example.messages)    another app
//
// FAKE_OPENCLAW_PHONE_APP: the package of the app (default com.example.video), so a test plays a real app's id.
//
// back: the screen before; home: the launcher. An act names the last snapshot, else `target_stale`; a ref the screen
// does not have, `target_not_found`. FAKE_OPENCLAW_PHONE_STATE: the state file (default $ALTA_USER_HOME/.fake-openclaw-phone.json).
// The state file keeps what was posted, so a test reads what the phone did.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const APP = "com.example.video";
export const LAUNCHER = "com.android.launcher3";
export const OTHER = "com.example.messages";

export const appOf = env => env.FAKE_OPENCLAW_PHONE_APP || APP;
const file = env => env.FAKE_OPENCLAW_PHONE_STATE ?? join(env.ALTA_USER_HOME ?? "/tmp", ".fake-openclaw-phone.json");
const load = env => { try { return JSON.parse(readFileSync(file(env), "utf8")); } catch { return { screen: "launcher", back: [], n: 0, caption: "", posted: null, acts: 0, gallery: [] }; } };
const save = (env, s) => writeFileSync(file(env), JSON.stringify(s, null, 2));
export const phoneState = env => (existsSync(file(env)) ? load(env) : null);

const node = (ref, role, extra = {}) => ({ ref, role, bounds: [0, 0, 100, 100], flags: { enabled: true, clickable: role === "button" || role === "icon" }, actions: role === "edit" ? ["set_text"] : ["activate"], ...extra });
const SCREENS = {
  launcher: s => ({ package: LAUNCHER, windowTitle: "Home", nodes: [node("icon-video", "icon", { text: "Video" }), node("icon-messages", "icon", { text: "Messages" }), node("grid", "list", { actions: ["scroll"] })] }),
  home: (s, env) => ({ package: appOf(env), windowTitle: "Video", nodes: [node("new", "button", { text: "New" })] }),
  gallery: (s, env) => ({ package: appOf(env), windowTitle: "Gallery", nodes: [node("clip-1", "image", { contentDescription: "clip 1" }), ...(s.gallery ?? []).map((g, i) => node(`video-${i + 1}`, "image", { contentDescription: g })), node("search", "edit", { viewId: "search_box" })] }),
  caption: (s, env) => ({ package: appOf(env), windowTitle: "New post", nodes: [node("caption", "edit", { viewId: "caption_input", text: s.caption }), node("pin", "edit", { viewId: "account_password", text: "hidden" }), node("post", "button", { text: "Post", flags: { enabled: !!s.caption, clickable: true } })] }),
  profile: (s, env) => ({ package: appOf(env), windowTitle: "Profile", nodes: [node("posted", "text", { text: `Posted: ${s.posted ?? ""}` }), ...(s.posted ? [node("video", "text", { text: s.video ?? "clip 1" }), node("link", "text", { text: `https://video.example/p/${s.n}` })] : [])] }),
  messages: s => ({ package: OTHER, windowTitle: "Messages", nodes: [node("send", "button", { text: "Send" })] }),
};
const MOVES = { launcher: { "icon-video": "home", "icon-messages": "messages" }, home: { new: "gallery" }, gallery: { "clip-1": "caption" } };
const screenOf = (s, env) => SCREENS[s.screen](s, env);

export function observe(env) {
  const s = load(env);
  s.n += 1;
  save(env, s);
  return { snapshotId: `snap-${s.n}`, ...screenOf(s, env) };
}

export function act(env, { snapshotId, action } = {}) {
  const s = load(env);
  s.acts += 1;
  const done = (code, message = null) => { save(env, s); return { code, message }; };
  if (snapshotId !== `snap-${s.n}`) return done("target_stale", "observe again");
  const go = to => { s.back.push(s.screen); s.screen = to; };
  const refs = screenOf(s, env).nodes.map(n => n.ref);
  switch (action?.type) {
    case "global_action":
      if (action.name === "home") { s.back = []; s.screen = "launcher"; return done("ok"); }
      if (action.name === "back") { s.screen = s.back.pop() ?? "launcher"; return done("ok"); }
      return done("ok");
    case "wait": return done("ok");
    case "scroll": return refs.includes(action.ref) ? done("ok") : done("target_not_found");
    case "set_text":
      if (!refs.includes(action.ref)) return done("target_not_found");
      if (s.screen === "caption" && action.ref === "caption") s.caption = action.text;
      return done("ok");
    case "activate": {
      if (!refs.includes(action.ref)) return done("target_not_found");
      const to = MOVES[s.screen]?.[action.ref];
      if (to) { s.video = "clip 1"; go(to); return done("ok"); }
      const v = /^video-(\d+)$/.exec(action.ref);
      if (s.screen === "gallery" && v) { s.video = s.gallery[Number(v[1]) - 1]; go("caption"); return done("ok"); }
      if (s.screen === "caption" && action.ref === "post") { if (!s.caption) return done("disabled", "the button is off"); s.posted = s.caption; go("profile"); return done("ok"); }
      return done("ok");
    }
    case "tap": return done("ok");
    default: return done("bad_action", "unknown action");
  }
}

/** The fake adb's media scan: a file put in the phone's gallery shows in the app's gallery screen. */
export function addToGallery(env, name) {
  const s = load(env);
  s.gallery = [...(s.gallery ?? []).filter(g => g !== name), name];
  save(env, s);
}
/** The fake adb's `rm`: the file leaves the gallery. */
export function removeFromGallery(env, name) {
  const s = load(env);
  s.gallery = (s.gallery ?? []).filter(g => g !== name);
  save(env, s);
}
