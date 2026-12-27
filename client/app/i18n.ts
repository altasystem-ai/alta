// Texts: the active universe's copy first, then the neutral copy; names of roles, kinds and the Daemon.

import { t as tx, type Lang } from "../../core/quests/standard";
import { text } from "../../core/universe/contract";
import type { AgentRole, Entity } from "../../core/worldmodel/types";
import enCopy from "../../content/copy/en.json";
import frCopy from "../../content/copy/fr.json";
import { S } from "./state";
import { releaseAnswerOf, type QuestStepLike } from "../../packages/ui-core/src/flows/chain";

// Each lot keeps its texts in its own file, content/copy/<lang>/<lot>.json, merged over the shared ones.
const parts = import.meta.glob("../../content/copy/*/*.json", { eager: true, import: "default" }) as Record<string, Record<string, string>>;
const part = (lang: Lang) => Object.entries(parts).filter(([p]) => p.includes(`/copy/${lang}/`)).sort(([a], [b]) => a.localeCompare(b)).reduce((o, [, c]) => ({ ...o, ...c }), {});
const NEUTRAL: Record<Lang, Record<string, string>> = { en: { ...(enCopy as any), ...part("en") }, fr: { ...(frCopy as any), ...part("fr") } };

export const copyOf = () => S.U.copy[S.lang] ?? S.U.copy.en ?? {};
export const T = (key: string, vars: Record<string, string | number> = {}) =>
  text(key, { ...(S.U.copy.en ?? {}), ...copyOf() }, { ...NEUTRAL.en, ...NEUTRAL[S.lang] }, Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, String(v)])));
export const has = (key: string) => key in copyOf() || key in (S.U.copy.en ?? {});
export const L = (x: any) => tx(x, S.lang);
/** A word of the universe in the player's language: the copy's vocab.* key when the universe gives one, its vocabulary otherwise. */
const word = (key: string, fallback: string) => has(key) ? T(key) : fallback;
export const levelWord = () => word("vocab.level", S.U.vocabulary.level.label);
export const edgeWord = () => word("vocab.edge", S.U.vocabulary.edge.label);
export const tagline = () => word("tagline", S.U.manifest.tagline);
export const roleLabel = (r: string) => word(`vocab.role.${r}`, S.U.vocabulary.roles[r as AgentRole]?.label ?? r);
export const roleGloss = (r: string) => word(`vocab.role.${r}.gloss`, S.U.vocabulary.roles[r as AgentRole]?.gloss ?? "");
export const kindLabel = (e: Entity) => (e.kind === "agent" || e.kind === "core") && e.role ? roleLabel(e.role) : word(`vocab.kind.${e.kind}`, S.U.vocabulary.kinds[e.kind].label);
export const kindGloss = (e: Entity) => (e.kind === "agent" || e.kind === "core") && e.role ? roleGloss(e.role) : word(`vocab.kind.${e.kind}.gloss`, S.U.vocabulary.kinds[e.kind].gloss ?? "");
/**
 * The Daemon's real name when known (the server reads IDENTITY.md, never its template hint, then OpenClaw's config:
 * runtimes/openclaw/lib/identity-md.mjs), else the name the player gave it in the game (the value `name` of the chart the wake
 * quest renders, kept in its release: its step `value-name`); the universe word otherwise.
 */
export const daemonName = () => S.identity ?? givenValue("core.wake", "value-name") ?? roleLabel("daemon");
/**
 * The owner's name as they gave it (the value `display-name` of the chart the settle quest renders, kept in its release:
 * its step `value-display-name`), read again at each evaluation, so a changed answer is the one said; else undefined.
 */
export const ownerName = () => givenValue("core.settle", "value-display-name");
/** The answer of a chart's value step, once done: the release's, as the server served the step. */
function givenValue(quest: string, step: string): string | undefined {
  const sv = S.ev?.views?.find(v => v.quest.uid === quest)?.steps.find(s => s.step.id === step);
  return sv?.status === "done" ? releaseAnswerOf(sv.step as QuestStepLike) : undefined;
}
export const agentName = (r: string) => r === "daemon" ? daemonName() : roleLabel(r);
export const avatarName = () => S.identity ?? word("vocab.avatar", S.U.vocabulary.avatar.label);

export function every(s: number): string {
  if (s < 3600) return `${Math.round(s / 60)} min`;
  if (s < 86400 * 1.5) return `${Math.round(s / 3600)} h`;
  if (s < 86400 * 20) return `${Math.round(s / 86400)} ${S.lang === "fr" ? "jours" : "days"}`;
  return `${Math.round(s / (86400 * 30.4))} ${S.lang === "fr" ? "mois" : "months"}`;
}
