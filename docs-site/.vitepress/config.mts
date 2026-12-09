// The global space of the documentation (Agent Charts and Alta OS): VitePress with the Alta theme (theme/), English at
// /, French at /fr/. Navigation in nav.ts (one entry per top-level section). The product spaces (docs-world/,
// docs-company/) reuse this theme and shared.ts; the spaces and their addresses are listed in ../scripts/sites.mjs.
// Hosting: docs.altasystem.ai, the spaces assembled into one site (see wrangler.toml; not deployed from here).
import { defineConfig } from "vitepress";
import { nav, sidebar } from "./nav.ts";
import { REPO, crossSpaceLink, frThemeWords, head, markdown, searchFr, siteTitle, spaceLinks, transformPageData, vue } from "./shared.ts";
// @ts-ignore: a plain ESM script of the site
import { writeLlms } from "../scripts/llms.mjs";
// @ts-ignore: a plain ESM script of the site
import { DOCS_URL } from "../scripts/sites.mjs";

export default defineConfig({
  title: "Alta OS",
  titleTemplate: ":title · Alta OS docs",
  description: "Package agents as Agent Charts for Alta OS: 5-minute quickstarts, guides, concepts and reference.",
  cleanUrls: true,
  lastUpdated: false,
  appearance: true,
  srcExclude: ["scripts/**", "README.md", "GLOSSARY.md"],
  sitemap: { hostname: DOCS_URL },
  // A link to another space is checked against that space's pages (shared.ts).
  ignoreDeadLinks: [crossSpaceLink],
  // Every page as Markdown next to its HTML, and /llms.txt, /llms-full.txt for agents.
  buildEnd(site) { writeLlms(site.outDir, site.pages, "docs"); },
  transformPageData,
  head: head("/", "Alta OS docs"),
  vue,
  markdown: markdown(spaceLinks("docs")),
  themeConfig: {
    logo: { src: "/logo.svg", alt: "" },
    siteTitle: siteTitle("docs"),
    socialLinks: [{ icon: "github", link: REPO }],
    outline: { level: [2, 3] },
    // Search: titles first (a rule id such as step.kind, a field, an executor is a heading), the generated core API last.
    search: {
      provider: "local",
      options: {
        locales: { fr: { translations: searchFr } },
        miniSearch: { searchOptions: { prefix: true, fuzzy: 0.15, boost: { title: 6, titles: 2, text: 1 }, boostDocument: (id: string) => (id.includes("/reference/advanced/") ? 0.25 : 1) } },
      },
    },
  },
  locales: {
    root: {
      label: "English", lang: "en",
      themeConfig: {
        nav: nav("en"),
        sidebar: sidebar("en"),
        editLink: { pattern: `${REPO}/edit/main/docs-site/:path`, text: "Edit this page" },
        footer: { message: "The standard, the SDK and the CLI are Apache-2.0; Alta OS is FSL-1.1-ALv2.", copyright: "Alta System" },
      },
    },
    fr: {
      label: "Français", lang: "fr", link: "/fr/",
      description: "Empaqueter des agents en Agent Charts pour Alta OS : démarrages en 5 minutes, guides, concepts et référence.",
      themeConfig: {
        nav: nav("fr"),
        sidebar: sidebar("fr"),
        editLink: { pattern: `${REPO}/edit/main/docs-site/:path`, text: "Modifier cette page" },
        ...frThemeWords,
        footer: { message: "Le standard, le SDK et la CLI sont sous Apache-2.0 ; Alta OS sous FSL-1.1-ALv2.", copyright: "Alta System" },
      },
    },
  },
});
