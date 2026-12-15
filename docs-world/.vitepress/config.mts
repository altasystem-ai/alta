// The Alta World space of the documentation: for quest and world authors. VitePress with the theme, Markdown
// extensions and shared config of the global space (docs-site/.vitepress/), English at /world/ (French
// pages in fr/, out of the build for now; its base and accent: SPACES in docs-site/scripts/sites.mjs). Navigation in nav.ts. Built and assembled
// with the other spaces by `npm run docs:build`.
import { defineConfig } from "vitepress";
import { nav, sidebar } from "./nav.ts";
import { REPO, crossSpaceLink, head, lostPages, markdown, notFoundHtml, siteTitle, spaceLinks, transformPageData, vue } from "../../docs-site/.vitepress/shared.ts";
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
  srcExclude: ["fr/**", "README.md"],
  // Page addresses are relative: they resolve under the base.
  sitemap: { hostname: `${WORLD_URL}/` },
  // A link to another space is checked against that space's pages (shared.ts).
  ignoreDeadLinks: [crossSpaceLink],
  // Every page as Markdown next to its HTML, and llms.txt, llms-full.txt for agents.
  buildEnd(site) { writeLlms(site.outDir, site.pages, "world"); },
  transformPageData,
  // The 404 page lists the pages most often wanted in its HTML too, for a reader without scripts (shared.ts).
  transformHtml: notFoundHtml("world"),
  head: head(WORLD_BASE, "Alta World docs", "world"),
  vue,
  markdown: markdown(spaceLinks("world")),
  themeConfig: {
    // The pages the 404 page lists (theme/components/NotFound.vue), those that exist.
    ...lostPages("world"),
    logo: { src: "/logo.svg", alt: "" },
    siteTitle: siteTitle("world"),
    socialLinks: [{ icon: "github", link: REPO }],
    outline: { level: [2, 3] },
    search: {
      provider: "local",
      options: {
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
  },
});
