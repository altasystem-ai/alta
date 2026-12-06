// The harness: ?c=<component>&state=<state>&theme=galaxy|alta&scheme=light|dark&lang=en|fr&motion=off&universe=…
// mounts one component in one state inside an <alta-provider> with a fake client. ?page=<name> opens a whole page
// (tokens, kitchen, rail). Everything here talks to FakeAltaClient: no server, no network.
// The test seam of the harness only: closed shadow roots are recorded so a spec can look inside the secret field
// (a page has no such hook; Playwright does not pierce closed roots). Installed before any element is defined.
const roots = new WeakMap<Element, ShadowRoot>();
const attach = Element.prototype.attachShadow;
Element.prototype.attachShadow = function (this: Element, init: ShadowRootInit) { const r = attach.call(this, init); roots.set(this, r); return r; };
(window as unknown as { __shadow(e: Element): ShadowRoot | undefined }).__shadow = e => roots.get(e);
import "../styles/index.css";
import "../styles/themes/galaxy.css";
import "../styles/themes/alta.css";
import "../src/register";
import { FIXTURES, PAGES, type Params } from "./fixtures";

const q = new URLSearchParams(location.search);
const params: Params = {
  c: q.get("c") ?? "", state: q.get("state") ?? "", page: q.get("page") ?? "",
  theme: q.get("theme") === "alta" ? "alta" : "galaxy",
  scheme: q.get("scheme") === "light" ? "light" : "dark",
  lang: q.get("lang") === "fr" ? "fr" : "en",
  motion: q.get("motion") === "off" ? "off" : "on",
  universe: q.get("universe") ?? "space",
  q,
};
document.documentElement.lang = params.lang;
document.documentElement.dataset.harnessTheme = params.theme;
document.documentElement.dataset.harnessScheme = params.scheme;

// The galaxy theme reads the game's variables: the harness gives it a universe's palette, as the game does.
const palettes = import.meta.glob("../../../universes/*/palette.json", { eager: true, import: "default" }) as Record<string, Record<string, string>>;
const palette = palettes[`../../../universes/${params.universe}/palette.json`];
if (params.theme === "galaxy" && palette) {
  for (const [k, v] of Object.entries(palette)) document.documentElement.style.setProperty(`--${k}`, v);
  const manifests = import.meta.glob("../../../universes/*/universe.json", { eager: true, import: "default" }) as Record<string, { fonts?: Record<string, string> }>;
  for (const [k, v] of Object.entries(manifests[`../../../universes/${params.universe}/universe.json`]?.fonts ?? {})) document.documentElement.style.setProperty(`--${k}`, v);
}

/** Fonts given to the harness (ALTA_UI_FONTS): loaded from /@fonts/ so the shots show the named typefaces. */
async function loadFonts() {
  if (q.get("fonts") === "off") return;
  try {
    const list: string[] = await (await fetch("/@fonts/list.json")).json();
    const faces = list.map(f => {
      const m = /^([a-z-]+?)-latin-(\d{3})-normal\.woff2$/.exec(f);
      if (!m) return null;
      const family = m[1].split("-").map(w => w[0].toUpperCase() + w.slice(1)).join(" ");
      return new FontFace(family, `url(/@fonts/${f})`, { weight: m[2] });
    }).filter((f): f is FontFace => !!f);
    await Promise.all(faces.map(async f => { await f.load(); document.fonts.add(f); }));
  } catch { /* no fonts: the fallbacks */ }
}

async function main() {
  await loadFonts();
  const stage = document.getElementById("stage")!;
  const provider = document.createElement("alta-provider") as HTMLElement & { client?: unknown; host?: unknown };
  provider.setAttribute("theme", params.theme);
  provider.setAttribute("scheme", params.scheme);
  provider.setAttribute("lang", params.lang);
  if (params.motion === "off") provider.setAttribute("motion", "off");
  stage.append(provider);
  const page = PAGES[params.page];
  if (page) await page(provider, params);
  else if (FIXTURES[params.c]) await FIXTURES[params.c](provider, params);
  else {
    const list = document.createElement("ul");
    for (const name of [...Object.keys(PAGES).map(p => `?page=${p}`), ...Object.keys(FIXTURES).map(c => `?c=${c}`)]) {
      const li = document.createElement("li"), a = document.createElement("a");
      a.href = name; a.textContent = name; li.append(a); list.append(li);
    }
    provider.append(list);
  }
  document.documentElement.dataset.ready = "1";
}
main();
