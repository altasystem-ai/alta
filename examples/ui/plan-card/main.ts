// A plan card on a page (docs-site/ui/quickstart.md). Run it from the repository: npx vite examples/ui/plan-card
// With ?server=1&t=<token> it talks to the owner's server that serves the page; without it, to the fake client of the
// library, which plays a whole run: plan, agree, run, proof.
import "../../../packages/ui/styles/index.css";
import "../../../packages/ui/styles/themes/alta.css";
import "../../../packages/ui/src/register";
import { createAltaClient, createRunStore } from "../../../packages/ui-core/src/index";
import { createFakeClient } from "../../../packages/ui-core/src/testing/fake-client";

const q = new URLSearchParams(location.search);
const client = q.get("server") ? createAltaClient({ token: q.get("t") ?? "" }) : createFakeClient("ok");

// One run, three views of it: the card plans at once (auto), its agreement starts the run, the progress follows it,
// the badge says what the proof found.
const store = createRunStore({ client, target: { executor: "setup.base", args: {} }, auto: true });
for (const tag of ["alta-plan-card", "alta-run-progress", "alta-proof-badge"]) {
  (document.querySelector(tag) as HTMLElement & { use(s: unknown): void }).use(store);
}

// What they say, as events.
for (const name of ["alta-plan", "alta-agreed", "alta-run-done", "alta-proof"]) {
  document.addEventListener(name, e => console.log(name, (e as CustomEvent).detail));
}
