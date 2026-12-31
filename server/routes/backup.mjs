// The backup of this Mac (server/lib/backup-state.mjs), for Settings › This Mac. What changes it are runs, each behind
// its plan card: `backup.init` (a disk chosen), `backup.run`, `backup.restore-test`, `backup.schedule`.
//
//   GET /api/backup   { supported: false } | { supported: true, installed, night, targets: [{ connector, disk?, here?,
//                     ageHours, fresh, restore, restoreAt? }], disks }, read now, read only, no capability
//
// In demo (`--demo`) nothing is read: an example (`example: true`).

import { send } from "../http.mjs";
import { DEMO } from "../lib/args.mjs";
import { backupState } from "../lib/backup-state.mjs";

const EXAMPLE = { example: true, supported: true, installed: true, night: true, disks: ["Studio"], targets: [{ connector: "local-disk", disk: "Studio", here: true, ageHours: 7, fresh: true, restore: "passed" }] };

export default [{ method: "GET", path: "/api/backup", handler: async (req, res) => send(res, 200, DEMO ? EXAMPLE : await backupState()) }];
