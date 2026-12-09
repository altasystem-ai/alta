// Alta World docs: for quest and world authors. VitePress with the theme, Markdown extensions and shared config of
// the Alta OS docs (docs-site/.vitepress/), English at /, French at /fr/, served under WORLD_URL
// (docs-site/scripts/sites.mjs, the one place for both sites' addresses). Navigation in nav.ts. Hosting: see
// wrangler.toml (prepared, not run).
import type MarkdownIt from "markdown-it";
import { defineConfig } from "vitepress";
import { nav, sidebar } from "./nav.ts";
import { REPO, frThemeWords, head, markdown, searchFr, transformPageData, vue } from "../../docs-site/.vitepress/shared.ts";
// @ts-ignore: a plain ESM script of the docs
import { writeLlms } from "../../docs-site/scripts/llms.mjs";
// @ts-ignore: a plain ESM script of the docs
import { DOCS_URL, WORLD_BASE, WORLD_URL } from "../../docs-site/scripts/sites.mjs";

/** A raw HTML link of a page (`<a href="/guides/">` on the home page) gets the site's base, as Markdown links do. */
function htmlLinksWithBase(md: MarkdownIt) {
  const add = (html: string) => html.replace(/(\shref=")\/(?!\/)/g, `$1${WORLD_BASE}`);
  md.core.ruler.push("alta-html-base", state => {
    for (const tok of state.tokens) {
      if (tok.type === "html_block") tok.content = add(tok.content);
      for (const c of tok.children ?? []) if (c.type === "html_inline") c.content = add(c.content);
    }
  });
}

export default defineConfig({
  base: WORLD_BASE,
  title: "Alta World",
  titleTemplate: ":title · Alta World docs",
  description: "Write quests the game can prove, then worlds around them: quickstart, guides, concepts and reference for Alta World authors.",
  cleanUrls: true,
  lastUpdated: false,
  appearance: true,
  srcExclude: ["README.md"],
  // Page addresses are relative: they resolve under the base.
  sitemap: { hostname: `${WORLD_URL}/` },
  // Every page as Markdown next to its HTML, and llms.txt, llms-full.txt for agents.
  buildEnd(site) { writeLlms(site.outDir, site.pages, "world"); },
  transformPageData,
  head: head(WORLD_BASE, "Alta World docs"),
  vue,
  markdown: markdown(htmlLinksWithBase),
  themeConfig: {
    logo: { src: "/logo.svg", alt: "" },
    siteTitle: "Alta World",
    socialLinks: [{ icon: "github", link: REPO }],
    outline: { level: [2, 3] },
    // The errors page, the CLI and the shared standards are on the Alta OS docs: the components link there.
    altaSite: { self: "world", docs: DOCS_URL, world: WORLD_URL },
    search: {
      provider: "local",
      options: {
        locales: { fr: { translations: searchFr } },
        miniSearch: { searchOptions: { prefix: true, fuzzy: 0.15, boost: { title: 6, titles: 2, text: 1 }, boostDocument: (id: string) => (id.includes("/reference/specs/") ? 0.25 : 1) } },
      },
    },
  },
  locales: {
    root: {
      label: "English", lang: "en",
      themeConfig: {
        nav: nav("en"),
        sidebar: sidebar("en"),
        editLink: { pattern: `${REPO}/edit/main/docs-world/:path`, text: "Edit this page" },
        footer: { message: "The standards, the SDK and the CLI are Apache-2.0; Alta World is FSL-1.1-ALv2.", copyright: "Alta System" },
      },
    },
    fr: {
      label: "Français", lang: "fr", link: "/fr/",
      description: "Écris des quêtes que le jeu sait prouver, puis des mondes autour : démarrage rapide, guides, concepts et référence pour les auteurs d'Alta World.",
      themeConfig: {
        nav: nav("fr"),
        sidebar: sidebar("fr"),
        editLink: { pattern: `${REPO}/edit/main/docs-world/:path`, text: "Modifier cette page" },
        ...frThemeWords,
        footer: { message: "Les standards, le SDK et la CLI sont sous Apache-2.0 ; Alta World sous FSL-1.1-ALv2.", copyright: "Alta System" },
      },
    },
  },
});
