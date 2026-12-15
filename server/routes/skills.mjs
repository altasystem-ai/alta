// GET /api/skills: the skills made on this machine (docs/standards/alta-skill-0.1.md), read only: `{ skills: [doc] }`,
// each one its `skill.json` (its revisions, the one in use, the agents that have it). A skill is given to an agent by
// the executor `skill.give`, through /api/runs like any step: a plan card, then the owner's agreement.

import { send } from "../http.mjs";
import { listSkills } from "../skills/store.mjs";

export default [
  { method: "GET", path: "/api/skills", handler: (req, res) => send(res, 200, { skills: listSkills() }) },
];
