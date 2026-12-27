// The skills of the demo's machine without a server (the static demo, the tests): content/demo/skills.demo.json, read
// by the engine's own rules (core/skills/view.ts), as `alta --demo` serves them.
import { skillsIn, type SkillAgent } from "../../../../core/skills/view";
import type { SkillDoc } from "../../../../core/skills/store";
import DEMO from "../../../../content/demo/skills.demo.json";
import { AltaError } from "../client";
import type { SkillsSource } from "../flows/skills";

type DemoFile = { skills: SkillDoc[]; agents: (SkillAgent & { space: string })[]; texts: Record<string, string> };

export function skillsDemo(): SkillsSource {
  const d = DEMO as unknown as DemoFile;
  return {
    list: space => {
      const agents = d.agents.filter(a => a.space === space).map(({ space: _, ...a }) => a);
      return Promise.resolve({ skills: skillsIn(d.skills, space, agents), agents });
    },
    text: (_space, slug) => (d.texts[slug] ? Promise.resolve(d.texts[slug]) : Promise.reject(new AltaError(404, "no such skill"))),
    mode: () => "demo",
  };
}
