// Where a todo's "Resume" goes (alta.system/1 §6): the one place every page reads it from (System's overview, what
// runs object by object, a connection's list, a workspace's team, a decision). A todo is a step of its chart's install
// plan; doing it is doing that step again, so Resume opens the step itself, never a list to look through:
//   - a todo about a connection that has a page of its own (connection-pages.ts: Telegram, Slack, Discord, WhatsApp)
//     opens that page, where that connection is done (its bot's card, its token): a channel's sign-in is not always a
//     step of the install quest the server serves for the chart (a provider already bound for the machine places none);
//   - any other todo opens Setup over that one step (`#setup/<chart>/<step>[?space=]`), which plays it alone
//     (ChartSetup.tsx, journey/session.ts stepGuide).
// desktop/tests/resume.test.ts checks every kind of todo of every chart of the catalog against this.
import type { SystemConnection } from "@altasystem/ui-core";
import { connectionViewOf, setupHash, systemHash, type SystemRoute } from "../chrome/pages";
import { connectionPageOf } from "./connection-pages";

/** What a todo says that its Resume reads. */
export interface ResumeTodo { chart: string; step: string; space?: string; connection?: string }

/** The connection page a todo opens, as a system route, or undefined when it opens Setup. */
export function resumeConnection(t: ResumeTodo, connections: readonly Pick<SystemConnection, "id" | "kind">[] = []): SystemRoute & { connection: string } | undefined {
  if (!t.connection || !connectionPageOf(t.connection)) return undefined;
  // A sign-in, a need or its bind: the connection's own page does them. A part of the chart stays in Setup.
  if (!/^(signin-|need-|part-bind-need-)/.test(t.step)) return undefined;
  const kind = connections.find(c => c.id === t.connection)?.kind ?? "channel";
  // A channel's page opens on the workspace the todo is in (its first segment, as its own links write it).
  const space = t.space && t.space !== "machine" && t.space !== "default" ? t.space : undefined;
  return { view: connectionViewOf(kind), connection: t.connection, ...(space ? { tail: [space] } : {}) };
}

/** The address a todo's Resume opens. */
export function resumeHash(t: ResumeTodo, connections?: readonly Pick<SystemConnection, "id" | "kind">[]): string {
  const page = resumeConnection(t, connections);
  return page ? systemHash(page) : setupHash(t.chart, t.step, t.space);
}
