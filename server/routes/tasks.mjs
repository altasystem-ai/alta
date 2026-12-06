// GET /api/tasks (lot Q2): the owner's tasks read at their source, read only. `{ source, tasks: [{ id, title, done }],
// problem? }`. The source is the Markdown file chosen by the owner (`--tasks ~/path.md`, WORLD_TASKS), the demo file
// in demo. There is no POST: the game never writes the file. Tasks typed in the game live in the save.

import { send } from "../http.mjs";
import { readTasks } from "../checks/task.mjs";

export default [
  { method: "GET", path: "/api/tasks", handler: async (req, res) => send(res, 200, await readTasks()) },
];
