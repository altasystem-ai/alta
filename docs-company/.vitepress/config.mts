// The Alta Company space of the documentation: what is specific to the team workspace. VitePress with the theme,
// Markdown extensions and shared config of the global space (docs-site/.vitepress/), English at /company/, French at
// /company/fr/ (its base and accent: SPACES in docs-site/scripts/sites.mjs). Navigation in nav.ts. Built and
// assembled with the other spaces by `npm run docs:build`.
import { defineConfig } from "vitepress";
import { nav, sidebar } from "./nav.ts";
import { REPO, crossSpaceLink, frThemeWords, head, markdown, searchFr, siteTitle, spaceLinks, transformPageData, vue } from "../../docs-site/.vitepress/shared.ts";
// @ts-ignore: a plain ESM script of the docs
import { writeLlms } from "../../docs-site/scripts/llms.mjs";
// @ts-ignore: a plain ESM script of the docs
import { spaceById, urlOf } from "../../docs-site/scripts/sites.mjs";

const BASE: string = spaceById("company").base;

export default defineConfig({
  base: BASE,
  title: "Alta Company",
  titleTemplate: ":title · Alta Company docs",
  description: "Alta Company, the workspace of a team and its agents: its documentation arrives with the product.",
  cleanUrls: true,
  lastUpdated: false,
  appearance: true,
  srcExclude: ["README.md"],
  sitemap: { hostname: `${urlOf("company")}/` },
  // A link to another space is checked against that space's pages (shared.ts).
  ignoreDeadLinks: [crossSpaceLink],
  // Every page as Markdown next to its HTML, and llms.txt, llms-full.txt for agents.
  buildEnd(site) { writeLlms(site.outDir, site.pages, "company"); },
  transformPageData,
  head: head(BASE, "Alta Company docs", "company"),
  vue,
  markdown: markdown(spaceLinks("company")),
  themeConfig: {
    logo: { src: "/logo.svg", alt: "" },
    siteTitle: siteTitle("company"),
    socialLinks: [{ icon: "github", link: REPO }],
    outline: { level: [2, 3] },
    search: { provider: "local", options: { locales: { fr: { translations: searchFr } } } },
  },
  locales: {
    root: {
      label: "English", lang: "en",
      themeConfig: {
        nav: nav("en"),
        sidebar: sidebar("en"),
        editLink: { pattern: `${REPO}/edit/main/docs-company/:path`, text: "Edit this page" },
        footer: { copyright: "Alta System" },
      },
    },
    fr: {
      label: "Français", lang: "fr", link: "/fr/",
      description: "Alta Company, l'espace de travail d'une équipe et de ses agents : sa documentation arrivera avec le produit.",
      themeConfig: {
        nav: nav("fr"),
        sidebar: sidebar("fr"),
        editLink: { pattern: `${REPO}/edit/main/docs-company/:path`, text: "Modifier cette page" },
        ...frThemeWords,
        footer: { copyright: "Alta System" },
      },
    },
  },
});
