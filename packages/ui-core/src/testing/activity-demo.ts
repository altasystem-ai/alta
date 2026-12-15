// The activity of the demo's workspace without a server (the static demo, the tests): the events of
// content/demo/activity.demo.json on their day, built by the engine's own rules (core/activity), as `alta --demo` serves
// them. Another day is empty. Writing the cap is refused as the demo server refuses it (403 `turned off`).
import { buildActivity, capSettings } from "../../../../core/activity/activity";
import DEMO from "../../../../content/demo/activity.demo.json";
import { AltaError } from "../client";
import type { ActivitySource } from "../flows/activity";

type DemoFile = { day: string; tz: string; teams: Record<string, string[]>; events: Parameters<typeof buildActivity>[0] };

export function activityDemo(): ActivitySource {
  const d = DEMO as unknown as DemoFile;
  return {
    activity: (space, day) => Promise.resolve(buildActivity(d.day === (day ?? d.day) ? d.events : [], {
      space, day: day ?? d.day, tz: d.tz, at: `${d.day}T18:00:00.000Z`, team: d.teams[space] ?? [],
    })),
    cap: () => Promise.resolve({ cap: capSettings(), problems: [] }),
    setCap: () => Promise.reject(new AltaError(403, "turned off")),
    mode: () => "demo",
  };
}
