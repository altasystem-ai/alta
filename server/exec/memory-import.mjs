// Executor memory.import { source: "obsidian", path }: brings the player's notes into the brain (gbrain, installed
// by the memory part):
//
//   gbrain import <folder> --allow-noncanonical-root --json
//
// Read in the engine and gbrain (P-5): `engine/scripts/brain/gbrain-obsidian-sync.sh` goes the other way (it exports
// the brain into a read-only Obsidian vault), so it is not used here. `gbrain import <dir>` (gbrain --help) imports a
// folder of Markdown into the brain; `--allow-noncanonical-root` because a vault is not the brain's own source
// folder; embeddings come from the provider the memory part chose (Ollama by default: no paid call). The vault is
// read; whether gbrain leaves anything in it is to be checked on the real machine with the owner (it keeps its resume
// checkpoint in the brain). The result gives counts only, never a page name or a path.

import { bin } from "../lib/bins.mjs";
import { argsProblems, pathIs, resolvePath } from "./args.mjs";
import { lastJson, runProgram } from "./proc.mjs";

const t = (en, fr) => ({ en, fr });
export const gbrain = () => { const p = bin("gbrain"); return p.includes("/") ? p : null; };

export default {
  id: "memory.import",
  validate(a) {
    const p = argsProblems("memory.import", a);
    if (!p.length && !pathIs(a.path, "dir")) p.push("path: this folder is not there");
    return p;
  },
  probe(a) { return { installed: !!gbrain(), vault: pathIs(`${a.path.replace(/\/$/, "")}/.obsidian`, "dir") }; },
  plan(a, probe) {
    const card = {
      summary: "Import a folder of notes into the brain",
      title: t("Bring your notes into the memory", "Apporte tes notes dans la mémoire"),
      body: {
        en: "Your notes (Markdown) are read and copied into your brain on this Mac, so your agents can recall them. Your folder is only read. It can take a while for a large vault.",
        fr: "Tes notes (Markdown) sont lues et copiées dans ton cerveau sur ce Mac, pour que tes agents s'en souviennent. Ton dossier est seulement lu. Ça peut prendre du temps pour un grand coffre.",
      },
      command: "gbrain import <your folder> --allow-noncanonical-root --json",
      writes: ["pages in your brain (gbrain), on this Mac"],
      reversible: false,
      progress: true,
      undo: { how: "none", text: t("The pages stay in the brain; gbrain can delete them one by one.", "Les pages restent dans le cerveau ; gbrain peut les supprimer une à une.") },
    };
    if (!probe.vault) card.note = t("This folder has no .obsidian inside: it is imported as plain notes.", "Ce dossier n'a pas de .obsidian dedans : il est importé comme de simples notes.");
    if (!probe.installed) card.blocked = t("The brain is not on this machine yet: build the memory first.", "Le cerveau n'est pas encore sur cette machine : construis d'abord la mémoire.");
    return card;
  },
  async run(a, { signal, log }) {
    const p = gbrain();
    if (!p) return { ok: false, error: "gbrain is not installed" };
    const dir = resolvePath(a.path);
    const r = await runProgram(p, ["import", dir, "--allow-noncanonical-root", "--json"], { signal, timeoutMs: 4 * 60 * 60 * 1000, hide: [dir], onLine: l => log?.(l) });
    const j = lastJson(r.stdout) ?? {};
    const counts = Object.fromEntries(Object.entries(j).filter(([, v]) => typeof v === "number").slice(0, 12));
    return r.code === 0 ? { ok: true, counts } : { ok: false, error: r.stderrTail.at(-1) ?? "gbrain import failed" };
  },
};
