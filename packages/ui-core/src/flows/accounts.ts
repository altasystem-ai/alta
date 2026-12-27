// The accounts of a machine as the settings show them (RFC 0031 §6): which provider does what by default (the system
// document's `defaults`, alta.system/1 §3d), the agents that keep their own, and the plan of changing a default
// (POST /api/system/binding/plan) and its agreement (POST /api/system/binding). Pure: no DOM; nothing is computed here
// that the document or the server does not say.
import { PROVIDERS, TIER_WORDS, providerConnection, type MindTier, type NeedKind } from "../../../../core/charts/needs";
import type { BindingChoice, OwnReason, SystemDefault } from "../../../../core/system/defaults";
import type { CatalogChart, SystemDocument } from "./system";
import { userOf, type ConnectionUser } from "./connections";
import type { ChartChangePlan } from "../client";
import type { Text } from "../model";

export type { BindingChoice, OwnReason, SystemDefault };

/** A need that follows a default and that the change moves, with its plan (none before Ready, or on the demo). */
export interface BindingFollow { instance: string; chart: string; space: string; project?: string; need: string; from: string; revision: number; inPlace?: true; plan?: NonNullable<ChartChangePlan["plan"]> }
/** A need the change leaves as it is: the document's reasons, `unfit` (the new provider cannot serve it), `refused` (its own change is refused now). */
export interface BindingKept { instance: string; need: string; provider: string; why: OwnReason | "unfit" | "refused"; detail?: string }
export interface BindingService { name: string; hosts: string[]; account: string; data: string[] }
/** What POST /api/system/binding/plan answers. */
export interface BindingPlan {
  kind: NeedKind; provider: string; from?: string; same?: true;
  choices: BindingChoice[]; follow: BindingFollow[]; kept: BindingKept[];
  services: BindingService[]; was?: BindingService[];
  signins: { id: string; why: Text }[];
  refused?: Text;
}
/** What POST /api/system/binding answers. */
export interface BindingResult {
  kind: NeedKind; provider: string; written: boolean;
  changed: { instance: string; revision: number; inPlace?: true }[];
  failed: { instance: string; need: string; reason: string; error: string }[];
  signins: { id: string; why: Text }[];
}

/** How a tier is said after a provider ("a strong model"). */
export const tierWords = (t: MindTier | undefined): Text | undefined => (t ? (TIER_WORDS[t] as Text) : undefined);
/** The need kind a provider of the closed table serves. */
export const providerKind = (id: string): NeedKind | undefined => PROVIDERS.find(x => x.id === id)?.kind;

/** The providers of a kind, in the closed table's order. */
export const kindProviders = (k: NeedKind): string[] => PROVIDERS.filter(p => p.kind === k).map(p => p.id);
/** The section of System a provider of the table is in (`account`, `machine`, `channel`), from the closed table. */
export const providerSection = (id: string): string | undefined => providerConnection(id);

/** A provider's name, from the closed table. */
export const providerTitle = (id: string | undefined): Text | undefined => {
  const p = PROVIDERS.find(x => x.id === id);
  return p ? (p.label as Text) : undefined;
};

/** One row of "which does what": the kind, its default and who follows it, with titles. */
export interface DefaultRowView { kind: NeedKind; provider?: string; title?: Text; tier?: MindTier; follow: ConnectionUser[] }
/** One agent that keeps its own: the instance, the need, its provider and why. */
export interface OwnRowView extends ConnectionUser { kind: NeedKind; need: string; provider: string; providerTitle: Text; tier?: MindTier; why: OwnReason }

/** The rows of the accounts page from the document: the defaults in its order, then every need that keeps its own. */
export function accountsView(doc: SystemDocument | null, catalog: readonly CatalogChart[] = []): { defaults: DefaultRowView[]; own: OwnRowView[] } {
  const titles = new Map<string, Text>(catalog.map(x => [x.id, x.title ?? x.id] as [string, Text]));
  const rows = doc?.defaults ?? [];
  return {
    defaults: rows.map(d => ({ kind: d.kind, ...(d.provider ? { provider: d.provider, title: providerTitle(d.provider) } : {}), ...(d.tier ? { tier: d.tier } : {}),
      follow: d.follow.map(f => userOf(f.instance, doc, titles)) })),
    own: rows.flatMap(d => d.own.map(o => ({ ...userOf(o.instance, doc, titles), kind: d.kind, need: o.need, provider: o.provider, providerTitle: providerTitle(o.provider) ?? { en: o.provider, fr: o.provider }, ...(o.tier ? { tier: o.tier } : {}), why: o.why }))),
  };
}

/** The revisions a plan was made for, as the agreement sends them back. */
export const planRevisions = (p: BindingPlan): Record<string, number> => Object.fromEntries(p.follow.map(f => [f.instance, f.revision]));
