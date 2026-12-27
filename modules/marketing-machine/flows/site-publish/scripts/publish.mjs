// Publishes the Lovable project named in target.json through Lovable's API (POST /v1/projects/<id>/publish), with the
// workspace API key of the step's service in a header, never in an address or a log, then follows the deployment
// until it ends (four minutes at most). It publishes only when the owner kept the item in the pick before it; left, nothing is called.
import { join } from "node:path";
import { call, done, fail, fileIn, folder, readJson, secret, step, writeJson } from "./lib.mjs";

const API = "https://api.lovable.dev/v1";
const VERSION = "2026-09-11";

const input = step();
const out = folder(input.writes.online);
const answer = readJson(fileIn(input.reads.answer, "picked.json") ?? fail("picked.json is missing: the owner's answer was not kept.", "picked.json manque : la réponse du propriétaire n'a pas été gardée."));
if (!(answer.picked ?? []).some(x => x?.id === "publish")) { writeJson(join(out, "online.json"), { published: false }); done("left as it is: nothing published", "laissé tel quel : rien n'a été publié"); }
const target = readJson(fileIn(input.reads.target, "target.json") ?? fail("target.json is missing.", "target.json manque."));
const project = String(target.lovable ?? "").trim();
if (!/^[A-Za-z0-9][A-Za-z0-9-]{3,63}$/.test(project)) fail("The block site names no Lovable project id.", "Le bloc site ne donne pas l'identifiant du projet Lovable.");

const key = secret("LOVABLE_API_KEY");
const headers = { "lovable-api-key": key, "lovable-version": VERSION };
const started = await call(`${API}/projects/${project}/publish`, { method: "POST", headers, body: {} });
if (!started.ok) fail(...(started.status === 402 || started.status === 403 ? [`${started.said.en} (Lovable's API needs a Business plan and a key of the project's workspace)`, `${started.said.fr} (l'API de Lovable demande une offre Business et une clé de l'espace de travail du projet)`] : [started.said]));
let deployment = started.data ?? {};
const id = String(deployment.id ?? "");
if (!/^[A-Za-z0-9_-]{1,100}$/.test(id)) fail("Lovable did not say which deployment it started.", "Lovable n'a pas dit quel déploiement il a lancé.");

const wait = Number(process.env.FLOW_LOVABLE_WAIT_MS ?? 2000);
const until = Date.now() + 240_000;
let pause = wait;
while (deployment.status === "running" && Date.now() < until) {
  await new Promise(r => setTimeout(r, pause));
  pause = Math.min(pause * 2, 5 * wait);
  const seen = await call(`${API}/projects/${project}/publish/${id}`, { headers });
  if (!seen.ok) fail(`${seen.said.en} (deployment ${id})`, `${seen.said.fr} (déploiement ${id})`);
  deployment = seen.data ?? {};
}
const url = /^https:\/\//.test(String(deployment.url ?? "")) ? String(deployment.url) : null;
writeJson(join(out, "online.json"), { project, deployment: id, status: deployment.status ?? "unknown", url, at: new Date().toISOString() });
if (deployment.status === "completed") done(`site online${url ? `: ${url}` : ""}`, `site en ligne${url ? ` : ${url}` : ""}`);
if (deployment.status === "running") done(`publication started, still running after four minutes (deployment ${id})`, `publication lancée, encore en cours après quatre minutes (déploiement ${id})`);
fail(`Lovable could not publish the project: ${String(deployment.error_message ?? deployment.status ?? "no status").slice(0, 200)}`, `Lovable n'a pas pu publier le projet : ${String(deployment.error_message ?? deployment.status ?? "aucun état").slice(0, 200)}`);
