// Executors backup.init, backup.run and backup.restore-test { connector }: the engine's backup module
// (engine/scripts/backup/alta-backup, restic underneath; targets in engine/backup/connectors):
//
//   backup.init          alta-backup password-init      the restic password, made in the macOS Keychain, never shown
//                        (local-disk) ~/.config/alta/backup/local-disk.yaml  the disk's volume name, from `target`
//                        alta-backup init <connector>   the repository (a dedicated folder on the disk; idempotent)
//   backup.run           alta-backup dump, then alta-backup backup <connector>
//   backup.restore-test  alta-backup restore-test <connector>   a sample restored in a temporary folder and compared
//
// Where each target reads its place and keys (P-5, read in the engine): local-disk reads `target.volume_name` (or
// `volume_uuid`) from its connector.yaml merged with the machine override above, and the password from the Keychain
// (alta-backup-restic/restic). r2 reads `target.endpoint` and `target.bucket` from ~/.config/alta/backup/r2.yaml and
// two Keychain items (alta-backup-r2/access-key-id and secret-access-key). When r2.yaml is absent and the quest gives
// `endpoint` and `bucket`, the card has two password fields (key_id, key): their values come with the agreement as the
// run's one-time Buffers (`ctx.secret`) and go to `alta-backup r2-init --endpoint E --bucket B` as JSON lines on its
// standard input, which stores them in the Keychain (security -i, never argv) and writes r2.yaml. Without them, the
// card of r2 stays blocked until the owner sets them himself.
//
// Nothing on a disk is ever erased. The override says the disk of the last card: another disk chosen takes its place (the
// backups already on the first disk stay there). One written by hand is left as it is, and the card says so. The results carry no path, bucket or key.
// Proof: `backup { maxAgeHours: 26 }`, `backup { restoreTested: true }`.

import { existsSync, readFileSync } from "node:fs";
import { mkdir, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { bin } from "../lib/bins.mjs";
import { HOME } from "../lib/paths.mjs";
import { trimmed } from "../lib/secrets.mjs";
import { argsProblems, pathIs } from "./args.mjs";
import { lastJson, runProgram } from "./proc.mjs";

const t = (en, fr) => ({ en, fr });
const OVERRIDES = () => join(HOME, ".config", "alta", "backup");
const HEAVY_MS = 6 * 60 * 60 * 1000;

export const program = () => { const p = bin("alta-backup"); return p.includes("/") ? p : null; };
/** The volume name of a `/Volumes/<name>/…` target. */
export const volumeOf = target => (typeof target === "string" && target.startsWith("/Volumes/") ? target.split("/")[2] || null : null);
/** The machine override of local-disk: YAML, the name as a JSON string (valid YAML, no quoting surprise). */
const OURS = "# Written by Alta (backup.init): the disk that holds the backup.\n";
export const localDiskYaml = volume => `${OURS}target:\n  volume_name: ${JSON.stringify(volume)}\n`;

/** The local disk's override on this machine: { volume } as Alta wrote it, { volume: null } written by hand, or null. */
function diskKept() {
  let text;
  try { text = readFileSync(join(OVERRIDES(), "local-disk.yaml"), "utf8"); } catch { return null; }
  const name = text.startsWith(OURS) ? /^ {2}volume_name: (".*")$/m.exec(text)?.[1] : undefined;
  try { return { volume: name ? String(JSON.parse(name)) : null }; } catch { return { volume: null }; }
}

const R2_KEYS = { key_id: "access_key_id", key: "secret_access_key" };
const plainKey = c => (c >= 0x30 && c <= 0x39) || (c >= 0x41 && c <= 0x5a) || (c >= 0x61 && c <= 0x7a) || [0x2b, 0x2f, 0x3d, 0x5f, 0x2e, 0x2d].includes(c);

/**
 * The two R2 keys of the run as JSON lines for `alta-backup r2-init` (a Buffer built without any string of a value),
 * the Buffers taken (to zero), or an error in words.
 */
export function r2KeyLines(ctx) {
  const taken = [], parts = [];
  for (const [arg, name] of Object.entries(R2_KEYS)) {
    const raw = typeof ctx?.secret === "function" ? ctx.secret(arg) : null;
    if (raw === null || raw === undefined) return { taken, error: `${arg}: the key was not given` };
    const buf = Buffer.isBuffer(raw) ? raw : Buffer.from(String(raw), "utf8");
    taken.push(buf);
    const v = trimmed(buf);
    if (v.length < 8 || v.length > 256 || !v.every(plainKey)) return { taken, error: `${arg}: this does not look like an R2 key (letters, digits and + / = _ . -)` };
    parts.push(Buffer.from(`{"name":"${name}","value":"`), v, Buffer.from(`"}\n`));
  }
  return { taken, stdin: Buffer.concat(parts) };
}

function validate(id, a) {
  const p = argsProblems(id, a);
  if (p.length) return p;
  if (!!a.endpoint !== !!a.bucket) p.push("endpoint and bucket go together");
  if ((a.endpoint || a.bucket) && a.connector !== "r2") p.push("endpoint and bucket are for the r2 connector");
  if (id === "backup.init" && a.connector === "local-disk") {
    if (!a.target) p.push("target is required for local-disk: the disk, as /Volumes/<name>");
    else if (!volumeOf(a.target)) p.push("target must be a disk, as /Volumes/<name>");
    else if (!pathIs(a.target, "dir")) p.push("target: this disk is not connected");
  }
  return p;
}

/**
 * @param {string[]} args
 * @param {{ signal?: AbortSignal, log?: (msg: string, data?: any) => void, timeoutMs?: number, stdin?: string | Buffer | null }} [opts]
 */
async function ab(args, { signal, log, timeoutMs = HEAVY_MS, stdin = null } = {}) {
  const p = program();
  if (!p) return { ok: false, error: "the backup module is not installed" };
  const r = await runProgram(p, args, { signal, timeoutMs, stdin, onLine: l => log?.(l) });
  const j = lastJson(r.stdout);
  const reason = j?.details?.reason ? String(j.details.reason).slice(0, 200) : null;
  // Only the verdict and the reason words: never a repository path, a bucket or a key.
  return r.code === 0 && j?.ok !== false ? { ok: true, verb: args[0] } : { ok: false, verb: args[0], error: reason ?? r.stderrTail.at(-1) ?? `alta-backup ${args[0]} failed` };
}

const CARDS = {
  "backup.init": a => ({
    summary: `Prepare the ${a.connector} backup`,
    title: t("Prepare the encrypted backup", "Préparer la sauvegarde chiffrée"),
    body: a.connector === "local-disk"
      ? { en: `A password for the backups is made in this Mac's Keychain (never shown here; a copy belongs in a password manager). Then a folder for the encrypted backups is created on the disk ${volumeOf(a.target) ?? ""}. Nothing on the disk is erased.`,
        fr: `Un mot de passe pour les sauvegardes est créé dans le Trousseau de ce Mac (jamais montré ici ; une copie a sa place dans un gestionnaire de mots de passe). Puis un dossier pour les sauvegardes chiffrées est créé sur le disque ${volumeOf(a.target) ?? ""}. Rien n'est effacé sur le disque.` }
      : { en: "A password for the backups is made in this Mac's Keychain (never shown here), then the encrypted repository is created in the bucket.", fr: "Un mot de passe pour les sauvegardes est créé dans le Trousseau de ce Mac (jamais montré ici), puis le dépôt chiffré est créé dans le bucket." },
    command: `alta-backup password-init && alta-backup init ${a.connector}`,
    writes: ["a Keychain item (alta-backup-restic)", a.connector === "local-disk" ? "~/.config/alta/backup/local-disk.yaml and a folder alta-backup-restic on the disk" : "the repository in the bucket"],
    reversible: false,
    undo: { how: "none", text: t("Nothing is erased by Alta; the backup folder stays on the disk.", "Alta n'efface rien ; le dossier de sauvegarde reste sur le disque.") },
  }),
  "backup.run": a => ({
    summary: `Back up now to ${a.connector}`,
    title: t("Make the first backup", "Faire la première sauvegarde"),
    body: { en: "The databases are dumped, then the Alta folders are backed up, encrypted. It can take a while the first time.", fr: "Les bases de données sont exportées, puis les dossiers d'Alta sont sauvegardés, chiffrés. La première fois peut prendre du temps." },
    command: `alta-backup dump && alta-backup backup ${a.connector}`,
    writes: ["a new encrypted snapshot on the target"],
    reversible: false,
    undo: { how: "none", text: t("A snapshot is only added, never replaces anything.", "Un instantané est seulement ajouté, il ne remplace rien.") },
  }),
  "backup.restore-test": a => ({
    summary: `Test a restore from ${a.connector}`,
    title: t("Check that a file comes back", "Vérifier qu'un fichier se récupère"),
    body: { en: "A sample of the backup is restored into a temporary folder and compared with the original, then the folder is removed. No file of the owner is touched.", fr: "Un échantillon de la sauvegarde est restauré dans un dossier temporaire et comparé à l'original, puis le dossier est retiré. Aucun fichier du propriétaire n'est touché." },
    command: `alta-backup restore-test ${a.connector}`,
    writes: ["the result of the test, in ~/.local/share/backup"],
    reversible: false,
    undo: { how: "none", text: t("Nothing to undo: the test changes no file.", "Rien à annuler : le test ne change aucun fichier.") },
  }),
};

const make = id => ({
  id,
  validate(a) { return validate(id, a ?? {}); },
  probe(a) {
    const restic = bin("restic").includes("/");
    return {
      installed: !!program(),
      // restic itself (pkg.install restic): a missing prerequisite the card offers to install first.
      ...(program() && !restic ? { missing: true } : {}),
      override: existsSync(join(OVERRIDES(), `${a.connector}.yaml`)),
      ...(a.connector === "local-disk" ? { disk: diskKept() } : {}),
    };
  },
  plan(a, probe) {
    const card = CARDS[id](a);
    if (!probe.installed) card.blocked = t("The backup module is not on this machine yet: the agents have to come in first.", "Le module de sauvegarde n'est pas encore sur cette machine : les agents doivent d'abord venir.");
    else if (id === "backup.init" && a.connector === "r2" && !probe.override && a.endpoint) {
      Object.assign(card, {
        ways: ["page"], secret: { input: "key_id", inputs: ["key_id", "key"], via: "stdin" },
        command: `alta-backup r2-init --endpoint ${a.endpoint} --bucket ${a.bucket} && alta-backup password-init && alta-backup init r2`,
        writes: ["two Keychain items (alta-backup-r2: access-key-id, secret-access-key)", "~/.config/alta/backup/r2.yaml (endpoint, bucket)", "a Keychain item (alta-backup-restic)", "the repository in the bucket"],
        note: t("The two keys of the R2 token go here (Access Key ID, then Secret Access Key). They go from this page to the owner's own server, then into this Mac's Keychain through the standard input of the backup module. Alta never shows them, logs them or keeps them.",
          "Les deux clés du jeton R2 se collent ici (Access Key ID, puis Secret Access Key). Elles vont de cette page au serveur du propriétaire, puis dans le Trousseau de ce Mac par l'entrée standard du module de sauvegarde. Alta ne les affiche pas, ne les note pas et ne les garde pas."),
      });
    }
    else if (a.connector === "r2" && !probe.override) card.blocked = t("The R2 bucket and its keys are not set on this machine yet (~/.config/alta/backup/r2.yaml and the Keychain): they have to be set first, or the backup goes to a disk instead.", "Le bucket R2 et ses clés ne sont pas encore posés sur cette machine (~/.config/alta/backup/r2.yaml et le Trousseau) : ils doivent d'abord être posés, ou la sauvegarde va sur un disque à la place.");
    else if (id === "backup.init" && a.connector === "local-disk" && probe.disk) {
      const now = probe.disk.volume, next = volumeOf(a.target);
      if (now === null) {
        // Written by hand: the disk it names is the one used, never the one asked.
        card.body = t("A password for the backups is made in this Mac's Keychain (never shown here). Then a folder for the encrypted backups is created on the disk that local-disk.yaml names. Nothing on the disk is erased.",
          "Un mot de passe pour les sauvegardes est créé dans le Trousseau de ce Mac (jamais montré ici). Puis un dossier pour les sauvegardes chiffrées est créé sur le disque que nomme local-disk.yaml. Rien n'est effacé sur le disque.");
        card.note = t("~/.config/alta/backup/local-disk.yaml was written by hand: the disk it names is kept.", "~/.config/alta/backup/local-disk.yaml a été écrit à la main : le disque qu'il nomme est gardé.");
      } else if (now !== next) card.note = t(`The backups go to the disk ${next} from now on. Those already on ${now} stay there.`, `Les sauvegardes vont désormais sur le disque ${next}. Celles déjà faites sur ${now} y restent.`);
    }
    return card;
  },
  async run(a, ctx) {
    const { signal, log, progress } = ctx;
    if (id === "backup.init") {
      if (a.connector === "r2" && a.endpoint && !existsSync(join(OVERRIDES(), "r2.yaml"))) {
        const k = r2KeyLines(ctx);
        try {
          if (k.error) return { ok: false, error: k.error };
          const r2 = await ab(["r2-init", "--endpoint", a.endpoint, "--bucket", a.bucket], { signal, log, timeoutMs: 60_000, stdin: k.stdin });
          if (!r2.ok) return r2;
          log?.("the R2 keys are in the Keychain");
        } finally {
          k.stdin?.fill(0);
          for (const b of k.taken) b.fill(0);
        }
      }
      const pw = await ab(["password-init"], { signal, log, timeoutMs: 60_000 });
      if (!pw.ok) return pw;
      if (a.connector === "local-disk") {
        const kept = diskKept(), volume = volumeOf(a.target);
        if (!kept || (kept.volume !== null && kept.volume !== volume)) {
          const file = join(OVERRIDES(), "local-disk.yaml"), tmp = `${file}.${process.pid}.tmp`;
          await mkdir(OVERRIDES(), { recursive: true, mode: 0o700 });
          await writeFile(tmp, localDiskYaml(volume), { mode: 0o600 });
          await rename(tmp, file);
          log?.("the backup disk is recorded");
        }
      }
      return ab(["init", a.connector], { signal, log });
    }
    if (id === "backup.run") {
      progress?.("dump");
      const d = await ab(["dump"], { signal, log });
      if (!d.ok) return d;
      progress?.("snapshot");
      const b = await ab(["backup", a.connector], { signal, log });
      return b;
    }
    return ab(["restore-test", a.connector], { signal, log });
  },
});

export default {
  ids: ["backup.init", "backup.run", "backup.restore-test"],
  byId: Object.fromEntries(["backup.init", "backup.run", "backup.restore-test"].map(id => [id, make(id)])),
};
