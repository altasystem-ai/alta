#!/usr/bin/env node
// `npm run forge -- "description"`: the world creator (lot W). Builds itself when its sources are newer than the
// build (tools/forge/build.mjs), then runs tools/forge/src/main.ts. See `npm run forge -- --help`.
import { pathToFileURL } from "node:url";
import { ensureForge } from "./build.mjs";

const { main } = await import(pathToFileURL((await ensureForge()).main).href);
process.exitCode = await main(process.argv.slice(2));
