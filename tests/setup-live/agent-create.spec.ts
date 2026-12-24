// Making an agent by talking, in Alta OS's own page: the card of the tab Team opens a conversation; the draft fills in
// beside it as the agent keeps it (the file it writes, written here in its place); the books of a skill to make are
// given in three ways; the button creates the agent and offers to try it. Its own server and home, on the fakes.
import { expect, test } from "@playwright/test";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sandbox } from "../../playwright.config";
import { SERVERS } from "../e2e/fixtures";

const port = SERVERS.setup.port - 2, base = `http://127.0.0.1:${port}`, token = "e2e-agent-token";
test.use({ locale: "fr-FR" });
const shots = process.env.ALTA_SHOTS;
let home = "", server: ChildProcess;

test.beforeAll(async () => {
  home = realpathSync(mkdtempSync(join(tmpdir(), "world-e2e-agent-")));
  mkdirSync(join(home, ".config/alta"), { recursive: true });
  writeFileSync(join(home, ".config/alta/system.toml"), 'target = "m-test01"\nlanguage = "French"\n');
  mkdirSync(join(home, "Livres"));
  server = spawn("node", ["server/server.mjs", "--port", String(port), "--allow-ask", "--allow-install", "--allow-setup", "--allow-flows", "--ui", join(process.env.ALTA_E2E_SETUP_HOME!, "ui")],
    { env: { ...process.env, ...sandbox(home), ALTA_TOKEN: token }, stdio: "ignore" });
  await expect.poll(() => fetch(`${base}/index.html`).then(r => r.ok, () => false), { timeout: 30_000 }).toBe(true);
});
test.afterAll(async () => {
  const gone = new Promise(r => server.once("exit", r));
  server.kill(); await gone;
  rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
});

test("from the card of the team to an agent that can be tried", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1360, height: 860 });
  const errors: string[] = [], shot = (n: string) => (shots ? page.screenshot({ path: join(shots, `${n}.png`) }) : undefined);
  page.on("pageerror", e => errors.push(String(e)));
  await page.goto(`${base}/?t=${token}#spaces/default/team`);
  const start = page.locator('[data-part="create"]');
  await expect(start).toContainText("Créer un agent");
  await shot("1-equipe");
  await start.click();

  await expect(page).toHaveURL(/#spaces\/default\/create\/[a-z0-9]{8}$/, { timeout: 30_000 });
  const id = page.url().split("/").at(-1)!, panel = page.locator(".agent-panel");
  await expect(panel).toContainText("Se remplit pendant la conversation");
  await expect(panel.locator("button")).toHaveCount(0);
  await shot("2-conversation");

  // The account at its limit: said in the page's words with the time it ends, never in the runtime's.
  await page.locator("#sessions textarea").fill("usage-limit");
  await page.keyboard.press("Enter");
  const failed = page.locator('[data-part="turn-error"]');
  await expect(failed).toContainText(/a atteint sa limite d'usage\. Reprise possible à \d+ h \d\d/);
  await expect(page.locator("#sessions")).not.toContainText("interruption");
  await shot("2b-limite");

  const draft = { name: "Guide spirituel", emoji: "🌙", role: "Accompagner une pratique de méditation", from: "spirit-guide", how: "Calme et chaleureux.",
    tasks: [{ title: "Méditation du matin", at: "07:00", do: "Proposer une méditation." }, { title: "Point de la semaine", at: "18:00", days: ["sunday"], do: "Faire le point." }],
    skills: ["spirit-guide/yoga", { from: "sources", subject: "Méditation", person: "Joe Dispenza", purpose: "Guider des méditations" }], deliver: "alta" };
  // The agent's own hand: its draft in the file it was given, checked by Alta after its answer to these words.
  writeFileSync(join(home, ".local/share/alta/agent-drafts", `${id}.json`), JSON.stringify(draft));
  await page.locator("#sessions textarea").fill("Un guide spirituel.");
  await page.keyboard.press("Enter");
  await expect(panel.locator(".agent-id b")).toHaveText("Guide spirituel");
  await expect(failed).toHaveCount(0);
  await expect(panel).toContainText("Méditation du matin, chaque jour à 7:00");
  await expect(panel).toContainText("Point de la semaine, dimanche à 18:00");
  await expect(panel).toContainText("Méditation, d'après Joe Dispenza");

  const books = panel.locator('[data-part="books"]');
  await shot("3-brouillon");
  await books.locator('[data-way="files"] input').setInputFiles({ name: "respiration.txt", mimeType: "text/plain", buffer: Buffer.from("Respirer.") });
  await expect(books).toContainText("1 fichier envoyé");
  const folder = books.locator('[data-way="folder"]');
  await folder.locator("input").fill("~/Absent");
  await folder.getByRole("button", { name: "Relier" }).click();
  await expect(books.getByRole("alert")).toHaveText("Ce dossier n'est pas sur cet ordinateur.");
  await folder.locator("input").fill("~/Livres");
  await folder.getByRole("button", { name: "Relier" }).click();
  await expect(folder).toContainText(join(home, "Livres"));
  // The chart that makes the skill is not there: said at once, and nothing that needs it is offered.
  await expect(books.locator('[data-part="missing"]')).toContainText("n'est pas installée");
  await expect(books.locator('[data-way="library"], [data-part="learn"]')).toHaveCount(0);
  await books.scrollIntoViewIfNeeded();
  await shot("4-livres");

  // Left, then resumed from the team.
  await page.goto(`${base}/#spaces/default/team`);
  await page.locator(`[data-draft="${id}"] a`).click();
  await expect(panel).toContainText("Guide spirituel");
  await panel.locator('[data-part="create"]').click();
  await expect(panel).toContainText("Création en cours");
  await shot("5-creation");
  await expect(panel).toContainText("Guide spirituel est prêt.", { timeout: 60_000 });
  await shot("6-pret");
  await panel.getByRole("button", { name: "L'essayer" }).click();
  await expect(page).toHaveURL(/#sessions\/new\?space=default&agent=guide-spirituel$/);
  await expect(page.locator(".session-new-name")).toHaveText("Guide spirituel");
  await shot("7-essayer");
  expect(errors).toEqual([]);
});
