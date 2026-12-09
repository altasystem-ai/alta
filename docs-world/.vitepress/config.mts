// The Alta World space of the documentation: for quest and world authors. VitePress with the theme, Markdown
// extensions and shared config of the global space (docs-site/.vitepress/), English at /world/, French at
// /world/fr/ (its base and accent: SPACES in docs-site/scripts/sites.mjs). Navigation in nav.ts. Built and assembled
// with the other spaces by `npm run docs:build`.
import { defineConfig } from "vitepress";
import { nav, sidebar } from "./nav.ts";
import { REPO, crossSpaceLink, frThemeWords, head, markdown, searchFr, siteTitle, spaceLinks, transformPageData, vue } from "../../docs-site/.vitepress/shared.ts";
// @ts-ignore: a plain ESM script of the docs
import { writeLlms } from "../../docs-site/scripts/llms.mjs";
// @ts-ignore: a plain ESM script of the docs
import { WORLD_BASE, WORLD_URL } from "../../docs-site/scripts/sites.mjs";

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
  // A link to another space is checked against that space's pages (shared.ts).
  ignoreDeadLinks: [crossSpaceLink],
  // Every page as Markdown next to its HTML, and llms.txt, llms-full.txt for agents.
  buildEnd(site) { writeLlms(site.outDir, site.pages, "world"); },
  transformPageData,
  head: head(WORLD_BASE, "Alta World docs", "world"),
  vue,
  markdown: markdown(spaceLinks("world")),
  themeConfig: {
    logo: { src: "/logo.svg", alt: "" },
    siteTitle: siteTitle("world"),
    socialLinks: [{ icon: "github", link: REPO }],
    outline: { level: [2, 3] },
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
