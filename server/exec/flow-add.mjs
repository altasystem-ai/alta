// Executor flow.add { chart, flow }: a flow an installed chart ships (alta-chart-extensions-0.2 §9 `flows`, the folder
// `flows/<flow>/` of the chart) becomes a flow of this machine (alta-flow-0.1 §7), approved as it is.
//
//   plan   reads the chart's folder: the flow is valid, it is this chart's; the card lists every file the approval
//          covers with its sha256, and the events and times the flow starts on
//   run    copies the folder into the flows of the machine (as `alta-flow add`), then keeps the approval of the
//          copy's files as they are now (as `alta-flow approve`): the owner's yes on the card is that approval
//   undo   puts back the flow that was there under this id, approved if it was; with none, removes the flow from the
//          machine. Its runs stay, each with its own copy. Refused when the flow there is no longer the one this run
//          put (added again since, or changed by hand): that one is not this run's to take away
//
// `space`: the instance's; a flow of a space other than default is kept apart, at ~/.local/state/alta/flows/spaces/
// <space>/<flow>/ under the key `<space>--<flow>`, and hears only the events of its space (RFC 0020 §7).
//
// Nothing of the flow runs here. No program is started: the files are copied by this process, never a symbolic link.

import { existsSync, lstatSync, realpathSync } from "node:fs";
import { join, sep } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { core } from "../lib/core.mjs";
import { release } from "../lib/charts.mjs";
import { addFlow, approve, flowDigests, flowKey, keepFlow, libraryDir, putBack, readFlowFolder, removeFlow, scriptDigests } from "../flows/store.mjs";
import { argsProblems } from "./args.mjs";
import { releaseFolder } from "../lib/release-folder.mjs";

const F = await core("flows/flow.ts");
const t = (en, fr) => ({ en, fr });
const keyed = a => flowKey(a.flow, a.space);
const where = a => (keyed(a) === a.flow ? `flows/${a.flow}` : `spaces/${a.space}/${a.flow}`);

/** The flow's folder in the installed chart, read and checked: `{ dir, flow, files }` or `{ error: { en, fr } }`. */
export function shipped(a) {
  const r = release(a.chart, a.space);
  const root = releaseFolder(r);
  if (!root) return { error: t(`The chart ${a.chart} is not installed on this machine.`, `Le chart ${a.chart} n'est pas installé sur cette machine.`) };
  const dir = join(root, "flows", a.flow);
  try {
    if (!existsSync(join(dir, "flow.json")) || lstatSync(dir).isSymbolicLink() || !realpathSync(dir).startsWith(realpathSync(root) + sep)) throw new Error("absent");
  } catch { return { error: t(`The chart ${a.chart} has no flow ${a.flow} (flows/${a.flow}/flow.json).`, `Le chart ${a.chart} n'a pas de flow ${a.flow} (flows/${a.flow}/flow.json).`) }; }
  let read;
  try { read = readFlowFolder(dir); } catch { return { error: t(`The flow ${a.flow} cannot be read.`, `Le flow ${a.flow} ne peut pas être lu.`) }; }
  const problems = F.checkFlow(read.flow, { files: read.files });
  if (read.flow?.id !== a.flow) problems.unshift(`its id is ${read.flow?.id}, not ${a.flow}`);
  if (read.flow?.chart !== undefined && read.flow.chart !== a.chart) problems.unshift(`it names the chart ${read.flow.chart}`);
  if (problems.length) return { error: t(`The flow ${a.flow} is not valid: ${String(problems[0]).slice(0, 200)}`, `Le flow ${a.flow} n'est pas valide : ${String(problems[0]).slice(0, 200)}`) };
  return { dir, flow: read.flow, files: scriptDigests(dir, read.flow) };
}

/** What starts the flow by itself, in words: one line per trigger. */
export function startsLines(flow) {
  return (flow.on ?? []).map(o => {
    if (o.schedule !== undefined) return t(`at the time ${o.schedule}${o.tz ? ` (${o.tz})` : ""}`, `à l'horaire ${o.schedule}${o.tz ? ` (${o.tz})` : ""}`);
    const pace = [o.batch ? t(`grouped by ${o.batch.max}`, `groupés par ${o.batch.max}`) : null, o.quiet ? t(`once none came for ${o.quiet}`, `quand aucun n'est arrivé depuis ${o.quiet}`) : null,
      o.limit ? t(`at most ${o.limit.runs} per ${o.limit.per}`, `au plus ${o.limit.runs} par ${o.limit.per}`) : null].filter(Boolean);
    return t(`on the event ${o.event}${pace.length ? ` (${pace.map(x => x.en).join(", ")})` : ""}`, `sur l'événement ${o.event}${pace.length ? ` (${pace.map(x => x.fr).join(", ")})` : ""}`);
  });
}

export default {
  id: "flow.add",
  validate(a) { return [...argsProblems("flow.add", a), ...(a?.chart === undefined ? ["chart is required"] : [])]; },
  async probe(a) {
    const s = shipped(a);
    return s.error ? { error: s.error } : { title: s.flow.title, steps: s.flow.steps.length, files: s.files, starts: startsLines(s.flow), there: !!libraryDir(keyed(a)) };
  },
  plan(a, probe) {
    const files = Object.entries(probe?.files ?? {});
    const starts = probe?.starts ?? [];
    const list = l => files.length ? ` ${l === "en" ? "Files approved" : "Fichiers approuvés"}: ${files.map(([p, h]) => `${p} (sha256 ${String(h).slice(0, 12)}…)`).join(", ")}.` : "";
    const begins = l => starts.length ? (l === "en" ? ` It starts by itself ${starts.map(x => x.en).join("; ")}.` : ` Il démarre tout seul ${starts.map(x => x.fr).join(" ; ")}.`) : (l === "en" ? " It starts only when a person starts it." : " Il ne démarre que quand une personne le lance.");
    const name = probe?.title?.en ?? a.flow, nom = probe?.title?.fr ?? name;
    const card = {
      summary: `Add the flow ${a.flow} of the chart ${a.chart}`,
      title: t("Add the flow", "Ajouter le flow"),
      body: {
        en: `The flow "${name}" (${probe?.steps ?? 0} steps) of the chart ${a.chart} is added to the flows of this machine.${begins("en")}${list("en")} Agreeing approves these files as they are; a change asks again.`,
        fr: `Le flow « ${nom} » (${probe?.steps ?? 0} étapes) du chart ${a.chart} est ajouté aux flows de cette machine.${begins("fr")}${list("fr")} Accepter approuve ces fichiers tels qu'ils sont ; un changement redemande l'accord.`,
      },
      command: `alta-flow add flows/${a.flow} && alta-flow approve ${keyed(a)}`,
      writes: [`~/.local/state/alta/flows/${where(a)}/ (a copy of the chart's flow)`, "~/.local/state/alta/flows/approvals.json (the approval of its files, by sha256)"],
      reversible: true,
      undo: { how: "auto", command: `alta-flow remove ${keyed(a)}`, text: probe?.there
        ? t("Puts back the flow that was there before. Its runs stay.", "Remet le flow qui était là avant. Ses runs restent.")
        : t("Removes the flow from this machine. Its runs stay.", "Retire le flow de cette machine. Ses runs restent.") },
    };
    if (probe?.error) card.blocked = probe.error;
    return card;
  },
  /** @param {any} a @param {import("./proc.mjs").RunCtx} [ctx] */
  async run(a, { log, card, keep } = {}) {
    const s = shipped(a);
    if (s.error) return { ok: false, error: s.error.en };
    // The yes covers the files the card listed: one that changed since asks again, with a card of its own.
    if (card && card.body?.en !== this.plan(a, await this.probe(a)).body.en) return { ok: false, error: `the files of the flow ${a.flow} changed since they were shown: ask again` };
    try {
      const before = keepFlow(keyed(a));
      keep?.({ before });
      const added = addFlow(s.dir, { space: a.space });
      approve(added.dir);
      keep?.({ before, put: flowDigests(keyed(a)) });
      log?.(`${added.replaced ? "replaced" : "added"} ${added.id}`);
      return { ok: true };
    } catch (e) { return { ok: false, error: String(e?.message ?? e).slice(0, 300) }; }
  },
  /** @param {any} a @param {{ state?: { before?: { dir: string, approved: boolean } | null, put?: Record<string, string> | null } }} [ctx] */
  async undo(a, { state } = {}) {
    try {
      const now = flowDigests(keyed(a));
      if (state?.put && now && !isDeepStrictEqual(now, state.put)) return { ok: false, error: `the flow ${a.flow} on this machine changed since this run: it stays as it is` };
      if (state?.before) putBack(keyed(a), state.before); else removeFlow(keyed(a));
      return { ok: true };
    } catch (e) { return { ok: false, error: String(e?.message ?? e).slice(0, 300) }; }
  },
};
