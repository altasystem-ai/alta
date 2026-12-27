// The list the steps per source run on: the sources a person kept, or all of them when nobody was asked.
import { join } from "node:path";
import { done, folder, readJson, step, writeJson } from "./lib.mjs";

const input = step();
const out = folder(input.writes.list);
const { sources } = readJson(join(input.reads.offered, "sources.json"));
const kept = input.reads.kept ? new Set(readJson(join(input.reads.kept, "picked.json")).picked.map(p => p.id)) : null;
const items = kept ? sources.filter(s => kept.has(s.id)) : sources;
writeJson(join(out, "items.json"), { items });
done(`${items.length} of ${sources.length} sources`, `${items.length} sources sur ${sources.length}`);
