// Alta OS developer docs: VitePress with the Alta theme (theme/), English at /, French at /fr/.
// Navigation in nav.ts (one entry per top-level section). Hosting: docs.altasystem.ai (see wrangler.toml; not deployed from here).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig } from "vitepress";
import { nav, sidebar } from "./nav.ts";
import { examplesPlugin } from "./markdown.ts";
// @ts-ignore: a plain ESM script of the site
import { writeLlms } from "../scripts/llms.mjs";

const REPO = "https://github.com/altasystem-ai/alta";

/** A page without a description in its front matter gets its lead (the first paragraph under its title), for search
 *  engines and link previews: the generated reference pages say their outcome there. */
function descriptionFromLead(src: string): string | undefined {
  const body = src.replace(/^---\n[\s\S]*?\n---\n/, "").split(/^# .*$/m)[1] ?? "";
  const lead = body.split(/\n\s*\n/).map(p => p.trim()).find(p => p && !/^(<|```|\||#|- |!\[)/.test(p));
  if (!lead) return undefined;
  const text = lead.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[`*]/g, "").replace(/\s+/g, " ").trim();
  return text.length > 220 ? `${text.slice(0, 217).replace(/\s+\S*$/, "")}…` : text;
}

const searchFr = {
  button: { buttonText: "Rechercher", buttonAriaLabel: "Rechercher" },
  modal: {
    displayDetails: "Afficher le détail", resetButtonTitle: "Effacer", backButtonTitle: "Fermer la recherche",
    noResultsText: "Aucun résultat pour", footer: { selectText: "choisir", navigateText: "parcourir", closeText: "fermer" },
  },
};

export default defineConfig({
  title: "Alta OS",
  titleTemplate: ":title · Alta OS docs",
  description: "Package agents as Agent Charts for Alta OS, and build quests and universes: 5-minute quickstarts, guides, concepts and reference.",
  cleanUrls: true,
  lastUpdated: false,
  appearance: true,
  srcExclude: ["scripts/**", "README.md", "GLOSSARY.md"],
  sitemap: { hostname: "https://docs.altasystem.ai" },
  // Every page as Markdown next to its HTML, and /llms.txt, /llms-full.txt for agents.
  buildEnd(site) { writeLlms(site.outDir, site.pages); },
  transformPageData(page, { siteConfig }) {
    if (page.frontmatter.description || page.frontmatter.layout === "home") return;
    try {
      const d = descriptionFromLead(readFileSync(join(siteConfig.srcDir, page.relativePath), "utf8"));
      if (d) { page.description = d; page.frontmatter.description = d; }
    } catch { /* a page without a source file keeps the site's description */ }
  },
  head: [
    ["link", { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" }],
    ["meta", { name: "theme-color", content: "#ffffff", media: "(prefers-color-scheme: light)" }],
    ["meta", { name: "theme-color", content: "#000000", media: "(prefers-color-scheme: dark)" }],
    ["meta", { property: "og:site_name", content: "Alta OS docs" }],
  ],
  // The UI components are Custom Elements (alta-*): Vue leaves them to the browser.
  vue: { template: { compilerOptions: { isCustomElement: (tag: string) => tag.startsWith("alta-") } } },
  markdown: {
    // One dark theme: code sits on a dark panel in both modes.
    theme: "github-dark",
    config: md => { md.use(examplesPlugin); },
  },
  themeConfig: {
    logo: { src: "/logo.svg", alt: "" },
    siteTitle: "Alta OS",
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
        footer: { message: "The standard, the SDK and the CLI are Apache-2.0; Alta OS and Alta World are FSL-1.1-ALv2.", copyright: "Alta System" },
      },
    },
    fr: {
      label: "Français", lang: "fr", link: "/fr/",
      description: "Empaqueter des agents en Agent Charts pour Alta OS, et créer des quêtes et des univers : démarrages en 5 minutes, guides, concepts et référence.",
      themeConfig: {
        nav: nav("fr"),
        sidebar: sidebar("fr"),
        editLink: { pattern: `${REPO}/edit/main/docs-site/:path`, text: "Modifier cette page" },
        outline: { level: [2, 3], label: "Sur cette page" },
        docFooter: { prev: "Page précédente", next: "Page suivante" },
        darkModeSwitchLabel: "Apparence", lightModeSwitchTitle: "Passer en clair", darkModeSwitchTitle: "Passer en sombre",
        sidebarMenuLabel: "Menu", returnToTopLabel: "Haut de page", langMenuLabel: "Langue", skipToContentLabel: "Aller au contenu",
        notFound: { title: "Page introuvable", quote: "Cette page n'existe pas, ou plus.", linkLabel: "Accueil", linkText: "Retour à l'accueil" },
        footer: { message: "Le standard, le SDK et la CLI sont sous Apache-2.0 ; Alta OS et Alta World sous FSL-1.1-ALv2.", copyright: "Alta System" },
      },
    },
  },
});
