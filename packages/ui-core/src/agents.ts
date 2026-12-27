// The agents being made by talking (GET, POST /api/agents/…, docs/standards/alta-agent-draft-0.1.md §5), as a page reads
// them: the server says what the draft holds and what Alta knows of each thing it names; nothing is worked out here.
import { callerOver, fetchTransport, type ClientOptions } from "./client";
import type { Text } from "./model";

export interface AgentSources { copies?: string[]; folder?: string; books?: string; run?: string }
export interface AgentDraftSkill {
  id?: string; title: Text | string; summary?: string;
  /** One of the machine's charts, one made on this machine, a public one, written in the conversation, to make from books and videos. */
  origin: "alta" | "machine" | "public" | "written" | "sources";
  by?: string; version?: string; page?: string; files?: string[]; check?: { ok: boolean; words: string }; text?: string;
  /** Whose teaching a skill to make comes from. */
  person?: string;
  sources?: AgentSources | null;
}
export interface AgentDraftView {
  id: string; space: string; session?: string; at: string;
  state: "talking" | "ready" | "creating" | "created" | "stopped";
  draft: null | {
    name: string; emoji?: string; role: string; how: string; from?: { id: string; title: Text; version: string; by: string };
    tasks?: { title: string; at: string; days?: string[]; do: string }[]; can?: ("web" | "files")[]; deliver?: "channel" | "alta";
  };
  skills: AgentDraftSkill[];
  /** What was looked for, in order. */
  looked: { at: string; what: "agents" | "skills" | "public"; n: number; from?: string; words?: string }[];
  /** The agent did not answer at the opening. */
  silent?: boolean;
  /** What the runtime said then. */
  why?: string;
  error?: string; chart?: string;
  /** The app's own window can pick a folder. */
  canPick: boolean;
}
export interface AgentDraftWaiting { id: string; at: string; state: AgentDraftView["state"]; name: string; emoji?: string; role: string }

export interface AgentsSource {
  waiting(space: string): Promise<AgentDraftWaiting[]>;
  start(space: string): Promise<AgentDraftView>;
  read(id: string): Promise<AgentDraftView>;
  create(id: string): Promise<AgentDraftView>;
  sources(id: string, subject: string, s: AgentSources): Promise<AgentDraftView>;
  pickFolder(): Promise<string | null>;
  drop(id: string): Promise<void>;
}

export function agentsSource(o: ClientOptions = {}): AgentsSource {
  const call = callerOver(fetchTransport(o), { token: () => (typeof o.token === "function" ? o.token() : o.token) ?? "" });
  const at = (id: string, act = "") => `/api/agents/drafts/${encodeURIComponent(id)}${act}`;
  return {
    waiting: space => call<{ drafts: AgentDraftWaiting[] }>("GET", `/api/agents/drafts?space=${encodeURIComponent(space)}`).then(r => r.drafts ?? []),
    start: space => call("POST", "/api/agents/drafts", { space }),
    read: id => call("GET", at(id)),
    create: id => call("POST", at(id, "/create"), {}),
    sources: (id, subject, s) => call("POST", at(id, "/sources"), { subject, ...s }),
    pickFolder: () => call<{ path: string | null }>("POST", "/api/agents/folder", {}).then(r => r.path),
    drop: id => call<unknown>("POST", at(id, "/drop"), {}).then(() => undefined),
  };
}
