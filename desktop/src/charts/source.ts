// Where the Charts page reads from: the owner's server (GET /api/system, GET /api/charts, GET /api/charts/file), or,
// in the demo and while the server has no GET /api/system yet, the demo machine with the charts' own files of this
// repository (their icons and previews, as the server would serve them).
import { liveOrDemo, systemSource, type SystemSource } from "@altasystem/ui-core";
import { systemDemo } from "@altasystem/ui-core/testing";
import type { Session } from "../journey/session";

const FILES = import.meta.glob("../../../modules/*/{icon.png,icon.webp,previews/*}", { eager: true, query: "?url", import: "default" }) as Record<string, string>;

/** The demo's catalog, its files read from the charts' folders. */
export function chartsDemo(): SystemSource {
  return {
    ...systemDemo(),
    async file(chart, file) {
      const url = FILES[`../../../modules/${chart}/${file}`];
      return url ? (await fetch(url)).blob() : undefined;
    },
  };
}

export function chartsSource(session: Session, said: (demo: boolean) => void = () => {}): SystemSource {
  return session.demo ? chartsDemo() : liveOrDemo(systemSource({ token: session.token }), chartsDemo(), mode => said(mode === "demo"));
}
