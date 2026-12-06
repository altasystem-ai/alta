// GET /api/media: the videos and pictures of the scenes (alta.cinematics/0.1 `video`), read only. A world's media sit
// in universes/<world>/media/, and in WORLD_MEDIA_DIR/<world>/ for media that do not ship with the code (produced
// later, too big for the repository). The client reads a file with the token and plays it from memory. The film of
// Alta has its own route (film.mjs, lot F); this one never serves it.
//   GET /api/media                 → { media: [{ world, file, path, bytes, type }] }
//   GET /api/media/:world/:file    → the file (closed list of types, at most 64 MB)

import { existsSync, readdirSync, statSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { send } from "../http.mjs";
import { ROOT } from "../lib/paths.mjs";

export const MEDIA_TYPES = { ".mp4": "video/mp4", ".webm": "video/webm", ".vtt": "text/vtt; charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg" };
export const MAX_BYTES = 64 * 1024 * 1024;
const WORLD = /^[a-z][a-z0-9-]{0,31}$/;
const FILE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,100}$/;

/** The folders a world's media may come from, in order. */
function roots(world) {
  const out = [join(ROOT, "universes", world, "media")];
  if (process.env.WORLD_MEDIA_DIR) out.push(join(resolve(process.env.WORLD_MEDIA_DIR), world));
  return out.filter(d => existsSync(d));
}

/** A served file, or null: the name, the type and the folder are all checked; nothing outside the folder is reached. */
export function mediaFile(world, file) {
  if (!WORLD.test(world) || !FILE.test(file) || file.includes("..") || !MEDIA_TYPES[extname(file).toLowerCase()]) return null;
  for (const dir of roots(world)) {
    const p = resolve(dir, file);
    if (!p.startsWith(dir + sep)) continue;
    if (existsSync(p) && statSync(p).isFile()) return p;
  }
  return null;
}

export function listMedia() {
  const worlds = new Set(readdirSync(join(ROOT, "universes")).filter(w => WORLD.test(w)));
  if (process.env.WORLD_MEDIA_DIR && existsSync(process.env.WORLD_MEDIA_DIR)) for (const w of readdirSync(process.env.WORLD_MEDIA_DIR)) if (WORLD.test(w)) worlds.add(w);
  const out = [];
  for (const world of [...worlds].sort()) {
    const seen = new Set();
    for (const dir of roots(world)) for (const file of readdirSync(dir).sort()) {
      if (seen.has(file) || !mediaFile(world, file)) continue;
      seen.add(file);
      out.push({ world, file, path: `/api/media/${world}/${file}`, bytes: statSync(join(dir, file)).size, type: MEDIA_TYPES[extname(file).toLowerCase()] });
    }
  }
  return out;
}

export default [
  { method: "GET", path: "/api/media", handler: async (req, res) => send(res, 200, { media: listMedia() }) },
  {
    method: "GET", path: "/api/media/:world/:file", handler: async (req, res, url, { world, file }) => {
      const p = mediaFile(world, file);
      if (!p) return send(res, 404, { error: "no such media" });
      if (statSync(p).size > MAX_BYTES) return send(res, 413, { error: "media too large" });
      return send(res, 200, await readFile(p), MEDIA_TYPES[extname(p).toLowerCase()]);
    },
  },
];
