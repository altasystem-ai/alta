// A universe pack written as a folder (GAPS G16): the layout of universes/<id>/ plus art.json, the one the guide
// docs-world/guides/universes/create.md teaches and examples/universe uses. checkPack reads one object; `assemblePack` makes it from
// the files, and `packFileOf` says in which file a field of the pack lives. Pure: the caller reads the files.

import type { UniversePack } from "../../../../core/universe/pack";

/** The files of a pack folder and the field of the pack each one fills. */
export const PACK_FOLDER_FILES: Readonly<Record<string, string>> = {
  "universe.json": "manifest", "vocabulary.json": "vocabulary", "palette.json": "palette",
  "copy/en.json": "copy.en", "copy/fr.json": "copy.fr", "art.json": "art", "onboarding.json": "onboarding", "cinematics.json": "cinematics",
};

/** The pack, from its files (`read(name)` returns the parsed file, or undefined when it is absent). */
export function assemblePack(read: (name: string) => unknown): UniversePack {
  const fr = read("copy/fr.json"), cin = read("cinematics.json");
  return {
    schema: "alta.universe/0.1",
    manifest: read("universe.json"), vocabulary: read("vocabulary.json"), palette: read("palette.json"),
    copy: { en: read("copy/en.json"), ...(fr !== undefined ? { fr } : {}) }, art: read("art.json"), onboarding: read("onboarding.json"),
    ...(cin !== undefined ? { cinematics: cin } : {}),
  } as UniversePack;
}

/** The pack folder's files, from a pack (the inverse of assemblePack). */
export function splitPack(pk: UniversePack): Record<string, unknown> {
  const out: Record<string, unknown> = {
    "universe.json": pk.manifest, "vocabulary.json": pk.vocabulary, "palette.json": pk.palette, "copy/en.json": pk.copy?.en, "art.json": pk.art, "onboarding.json": pk.onboarding,
  };
  if (pk.copy?.fr) out["copy/fr.json"] = pk.copy.fr;
  if (pk.cinematics) out["cinematics.json"] = pk.cinematics;
  return out;
}

/** The file of a pack folder a field of the pack lives in, and the field inside that file. */
export function packFileOf(field: string): { file?: string; field: string } {
  for (const [file, prefix] of Object.entries(PACK_FOLDER_FILES)) {
    if (field === prefix) return { file, field: "" };
    if (field.startsWith(prefix + ".") || field.startsWith(prefix + "[")) return { file, field: field.slice(prefix.length).replace(/^\./, "") };
  }
  return { field };
}
