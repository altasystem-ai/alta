// The catalog of one space without a server (the static demo, the tests): the demo's catalog (system-demo.ts, read
// from the charts' own chart.json) as `GET /api/charts?space=` answers it for a space of the demo machine: each chart's
// scope (`chartScope`), the roles its agents would hold (`space.roles`), its version installed in that space or in the
// machine scope (content/demo/system.demo.json). Nothing talks to a server; nothing changes.
import teamLead from "../../../../modules/team-lead/chart.json";
import marketingMachine from "../../../../modules/marketing-machine/chart.json";
import coreAgents from "../../../../agents/chart.json";
import { fromShort } from "../../../../core/charts/short";
import { chartMainRole, chartRoles, chartScope, MAIN_AGENT } from "../../../../core/spaces/spaces";
import { AltaError } from "../client";
import type { SpaceCatalogSource, SpaceChart } from "../flows/spaces-add";
import { DEMO_CATALOG, DEMO_SYSTEM } from "./system-demo";

/** The charts of the demo's catalog that are of space scope, read from their chart.json; every other is of the machine scope. */
const SPACE_CHARTS = new Map(([teamLead, marketingMachine, coreAgents].map(c => fromShort(c)) as unknown as { id: string; kind: string; space?: unknown }[])
  .filter(c => chartScope(c as never) === "space").map(c => [c.id, c]));

/** The demo's catalog as one space of the demo machine sees it; 404 for a space the demo machine does not have. */
export function spaceCatalogOf(space: string): SpaceChart[] {
  if (!DEMO_SYSTEM.spaces.some(s => s.id === space)) throw new AltaError(404, `no space ${space} on this machine`);
  return DEMO_CATALOG.map(row => {
    const { installed: _any, ...c } = row;
    const own = SPACE_CHARTS.get(c.id);
    const scope = own ? space : "machine";
    const r = DEMO_SYSTEM.releases.find(x => x.chart === c.id && x.space === scope);
    const roles = own ? chartRoles(own) : {};
    // Its agent that would be the main agent there: the role its `space.main` names, held by the main agent in the demo's document.
    const lent = own ? chartMainRole(own) : null;
    const onMain = lent && DEMO_SYSTEM.spaces.find(s => s.id === space)?.roles?.[lent]?.agent === MAIN_AGENT ? [roles[lent]] : [];
    return { ...structuredClone(c), scope, ...(r ? { installed: r.version } : {}), ...(Object.keys(roles).length ? { roles } : {}), ...(onMain.length ? { onMain } : {}) } as SpaceChart;
  });
}

export function spaceCatalogDemo(o: { delay?: number } = {}): SpaceCatalogSource {
  return {
    catalog: space => new Promise((ok, ko) => setTimeout(() => { try { ok(spaceCatalogOf(space)); } catch (e) { ko(e); } }, o.delay ?? 0)),
    mode: () => "demo",
  };
}
