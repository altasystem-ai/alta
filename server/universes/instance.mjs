// The one service of forged worlds of this server, shared by /api/universes and /api/forge.
import { createUniverses } from "./service.mjs";

export const universes = createUniverses();
