// Runs only when the step publish wrote something (its items.json holds one item then, none otherwise): what this step
// says once done, the event article.published, so never announces work that was not written.
import { join } from "node:path";
import { done, readJson, step } from "./lib.mjs";

const input = step();
const { items } = readJson(join(input.reads.published, "items.json"));
const title = items.find(i => i.id === input.item)?.title;
done(title ?? "written", title ?? "écrit");
