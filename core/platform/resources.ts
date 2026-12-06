// What a step, a choice or an executor needs of the machine, written like Kubernetes resources (docs/standards/
// resources.md): `{ cpu: 4, memory: "16Gi", disk: "20Gi", gpu: true, arch: ["arm64"] }`, any subset. The server
// measures the machine read only (Host.machine, server/lib/mode.mjs); `missing()` says what falls short, and
// `shortText()` says it to the player in one line ("Needs 16 GB of memory (this machine: 8 GB)"). A resource the server
// did not measure is never refused on a guess.

import type { Text } from "../quests/standard";
import { ARCHES, type Arch } from "./platform";

/** Declared needs. cpu: cores (a number, "4" or "500m"); memory and disk: bytes or a quantity ("16Gi", "512Mi", "20G"). */
export interface Resources {
  cpu?: number | string;
  memory?: number | string;
  /** Free disk space on the volume of the player's home. */
  disk?: number | string;
  /** A GPU the models can use (Apple Silicon's unified memory counts). */
  gpu?: boolean;
  /** The processor families it runs on. */
  arch?: Arch[];
}
export const RESOURCE_KEYS = ["cpu", "memory", "disk", "gpu", "arch"] as const;
export type ResourceKey = (typeof RESOURCE_KEYS)[number];

/** What the server measured (Host.machine): cores, total memory and free disk in bytes, a usable GPU. */
export interface Measured { cpu?: number; memory?: number; disk?: number; gpu?: boolean }

const BIN: Record<string, number> = { Ki: 2 ** 10, Mi: 2 ** 20, Gi: 2 ** 30, Ti: 2 ** 40, Pi: 2 ** 50 };
const DEC: Record<string, number> = { k: 1e3, K: 1e3, M: 1e6, G: 1e9, T: 1e12, P: 1e15 };
/** The largest quantity accepted (1 Pi): beyond, a typo. */
const BYTES_MAX = 2 ** 50;
const CPU_MAX = 1024;

/** A quantity in bytes ("16Gi", "20G", "512Mi", 1073741824), or null when malformed. */
export function parseBytes(q: unknown): number | null {
  if (typeof q === "number") return Number.isFinite(q) && q > 0 && q <= BYTES_MAX ? q : null;
  if (typeof q !== "string") return null;
  const m = /^(\d+(?:\.\d+)?)(Ki|Mi|Gi|Ti|Pi|k|K|M|G|T|P)?$/.exec(q.trim());
  if (!m) return null;
  const n = Number(m[1]) * (m[2] ? (BIN[m[2]] ?? DEC[m[2]]) : 1);
  return n > 0 && n <= BYTES_MAX ? n : null;
}
/** Cores (4, "4", "2.5", "500m" = half a core), or null when malformed. */
export function parseCpu(q: unknown): number | null {
  const n = typeof q === "number" ? q : typeof q === "string" && /^\d+(\.\d+)?m?$/.test(q.trim()) ? (q.trim().endsWith("m") ? Number(q.trim().slice(0, -1)) / 1000 : Number(q)) : NaN;
  return Number.isFinite(n) && n > 0 && n <= CPU_MAX ? n : null;
}

/** The problems of a declared block, each "resources.<key>: …" (rule ids resources.*), empty when valid. */
export function checkResources(r: unknown): string[] {
  if (!r || typeof r !== "object" || Array.isArray(r)) return ["resources.field: an object such as { \"memory\": \"16Gi\" }"];
  const o = r as Record<string, unknown>, p: string[] = [];
  for (const k of Object.keys(o)) if (!(RESOURCE_KEYS as readonly string[]).includes(k)) p.push(`resources.field: unknown resource ${k} (cpu, memory, disk, gpu or arch)`);
  if (!Object.keys(o).length) p.push("resources.field: empty: name at least one resource");
  if ("cpu" in o && parseCpu(o.cpu) === null) p.push(`resources.cpu: cores, as 4, "4" or "500m" (at most ${CPU_MAX})`);
  if ("memory" in o && parseBytes(o.memory) === null) p.push("resources.memory: a quantity such as \"16Gi\" or \"512Mi\"");
  if ("disk" in o && parseBytes(o.disk) === null) p.push("resources.disk: a quantity such as \"20Gi\"");
  if ("gpu" in o && o.gpu !== true) p.push("resources.gpu: true, or leave it out");
  if ("arch" in o && (!Array.isArray(o.arch) || !o.arch.length || o.arch.some(a => !(ARCHES as readonly unknown[]).includes(a)))) p.push(`resources.arch: a list of ${ARCHES.join(", ")}`);
  return p;
}

/** One resource that falls short: what is needed, what the machine has (bytes, cores, or the arch). */
export interface Short { key: ResourceKey; need: number | boolean | Arch[]; have: number | boolean | Arch }

/** The machine a check is made against: its arch and its measures. */
export interface MachineSide { arch?: Arch; machine?: Measured }

/** What falls short on this machine, in the order cpu, memory, disk, gpu, arch. Unmeasured: never short. */
export function missing(r: Resources | null | undefined, h: MachineSide | null | undefined): Short[] {
  if (!r || !h) return [];
  const m = h.machine ?? {}, out: Short[] = [];
  const cpu = r.cpu !== undefined ? parseCpu(r.cpu) : null;
  if (cpu !== null && typeof m.cpu === "number" && m.cpu < cpu) out.push({ key: "cpu", need: cpu, have: m.cpu });
  for (const k of ["memory", "disk"] as const) {
    const need = r[k] !== undefined ? parseBytes(r[k]) : null;
    // Measured memory is rounded like the label on the machine (a "16 GB" VM that reports 15.6 has 16).
    const have = m[k];
    if (need !== null && typeof have === "number" && roundGB(have, k) < roundGB(need, k)) out.push({ key: k, need, have });
  }
  if (r.gpu === true && m.gpu === false) out.push({ key: "gpu", need: true, have: false });
  if (r.arch?.length && h.arch && !r.arch.includes(h.arch)) out.push({ key: "arch", need: r.arch, have: h.arch });
  return out;
}

/** The larger of two blocks, key by key (a step and its executor). */
export function mergeResources(a: Resources | null | undefined, b: Resources | null | undefined): Resources | undefined {
  if (!a) return b ?? undefined;
  if (!b) return a;
  const out: Resources = { ...a };
  if (b.cpu !== undefined) out.cpu = a.cpu === undefined || (parseCpu(b.cpu) ?? 0) > (parseCpu(a.cpu) ?? 0) ? b.cpu : a.cpu;
  for (const k of ["memory", "disk"] as const) if (b[k] !== undefined) out[k] = a[k] === undefined || (parseBytes(b[k]) ?? 0) > (parseBytes(a[k]) ?? 0) ? b[k] : a[k];
  if (b.gpu) out.gpu = true;
  if (b.arch) out.arch = a.arch ? a.arch.filter(x => b.arch!.includes(x)) : b.arch;
  return out;
}

/** GB as people read them on a label: memory in GiB rounded to a whole number, disk to one decimal under 10. */
function roundGB(bytes: number, k: "memory" | "disk"): number {
  const gb = bytes / 2 ** 30;
  return k === "memory" ? Math.round(gb) : gb < 10 ? Math.round(gb * 10) / 10 : Math.round(gb);
}
const gbText = (bytes: number, k: "memory" | "disk", fr: boolean) => {
  const gb = bytes / 2 ** 30;
  const shown = gb >= 1 ? String(roundGB(bytes, k)) : String(Math.round(bytes / 2 ** 20));
  const unit = gb >= 1 ? (fr ? "Go" : "GB") : (fr ? "Mo" : "MB");
  return `${fr ? shown.replace(".", ",") : shown} ${unit}`;
};
const cores = (n: number, fr: boolean) => `${fr ? String(n).replace(".", ",") : n} ${fr ? (n > 1 ? "cœurs" : "cœur") : n === 1 ? "core" : "cores"}`;
const ARCH_NAME: Record<Arch, Record<"en" | "fr", string>> = {
  arm64: { en: "an Apple Silicon (arm64) processor", fr: "un processeur Apple Silicon (arm64)" },
  x64: { en: "an Intel or AMD (x64) processor", fr: "un processeur Intel ou AMD (x64)" },
};

function part(s: Short, lang: "en" | "fr"): string {
  const fr = lang === "fr";
  switch (s.key) {
    case "cpu": return fr ? `${cores(s.need as number, true)} de processeur (cette machine : ${cores(s.have as number, true)})` : `${cores(s.need as number, false).replace(/ cores?$/, n => " processor" + n)} (this machine: ${cores(s.have as number, false)})`;
    case "memory": return fr ? `${gbText(s.need as number, "memory", true)} de mémoire (cette machine : ${gbText(s.have as number, "memory", true)})` : `${gbText(s.need as number, "memory", false)} of memory (this machine: ${gbText(s.have as number, "memory", false)})`;
    case "disk": return fr ? `${gbText(s.need as number, "disk", true)} libres sur le disque (cette machine : ${gbText(s.have as number, "disk", true)})` : `${gbText(s.need as number, "disk", false)} of free disk (this machine: ${gbText(s.have as number, "disk", false)})`;
    case "gpu": return fr ? "un processeur graphique que les modèles peuvent utiliser (cette machine n'en a pas)" : "a GPU the models can use (this machine has none)";
    case "arch": {
      const need = (s.need as Arch[]).map(a => ARCH_NAME[a][lang]).join(fr ? " ou " : " or ");
      return fr ? `${need} (cette machine : ${s.have})` : `${need} (this machine: ${s.have})`;
    }
  }
}

/** The one-line reason, in English and French: "Needs 16 GB of memory (this machine: 8 GB)." Null when nothing is short. */
export function shortText(short: Short[]): Text {
  if (!short.length) return null;
  const say = (lang: "en" | "fr") => {
    const parts = short.map(s => part(s, lang));
    const list = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")}${lang === "fr" ? " et " : " and "}${parts.at(-1)}`;
    return `${lang === "fr" ? "Il faut" : "Needs"} ${list}.`;
  };
  return { en: say("en"), fr: say("fr") };
}

/** The smallest machine the validators try a choice step on: one core, 1 GB of memory, no free disk, no GPU. */
export const SMALLEST_MACHINE: Measured = { cpu: 1, memory: 2 ** 30, disk: 0, gpu: false };
