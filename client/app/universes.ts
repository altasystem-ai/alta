// Loads every universe folder found under universes/ and checks it against the contract.
// The client never names a universe: it only reads what the folders provide.

import { checkUniverse, type Universe } from "../../core/universe/contract";

const manifests = import.meta.glob("../../universes/*/universe.json", { eager: true, import: "default" });
const vocab = import.meta.glob("../../universes/*/vocabulary.json", { eager: true, import: "default" });
const palettes = import.meta.glob("../../universes/*/palette.json", { eager: true, import: "default" });
const copies = import.meta.glob("../../universes/*/copy/*.json", { eager: true, import: "default" });
const skins = import.meta.glob("../../universes/*/skin.css", { eager: true, query: "?inline", import: "default" });
const guides = import.meta.glob("../../universes/*/onboarding.json", { eager: true, import: "default" });
const scenes = import.meta.glob("../../universes/*/cinematics.json", { eager: true, import: "default" });
// The neutral scenes, used by a universe that has none (lot C writes the file).
const neutralScenes = Object.values(import.meta.glob("../../content/cinematics.json", { eager: true, import: "default" }))[0];
const renderers = import.meta.glob("../../universes/*/render.ts", { eager: true, import: "renderer" });

export function loadUniverses(): { list: Universe[]; problems: string[] } {
  const list: Universe[] = [], problems: string[] = [];
  for (const path of Object.keys(manifests).sort()) {
    const dir = path.replace(/universe\.json$/, "");
    const copy: Record<string, any> = {};
    for (const [cp, c] of Object.entries(copies)) if (cp.startsWith(dir + "copy/")) copy[cp.slice(dir.length + 5, -5)] = c;
    const u = {
      manifest: manifests[path], vocabulary: vocab[dir + "vocabulary.json"], palette: palettes[dir + "palette.json"],
      copy, renderer: renderers[dir + "render.ts"], skin: skins[dir + "skin.css"] as string | undefined, onboarding: guides[dir + "onboarding.json"],
      cinematics: scenes[dir + "cinematics.json"] ?? neutralScenes,
    } as Universe;
    const p = checkUniverse(u);
    if (p.length) problems.push(`${dir}: ${p.join(", ")}`);
    else list.push(u);
  }
  list.sort((a, b) => (a.manifest.order ?? 99) - (b.manifest.order ?? 99));
  return { list, problems };
}
