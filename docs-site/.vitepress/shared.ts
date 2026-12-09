// What the two docs sites share in their VitePress config (docs-site/.vitepress/config.mts and
// docs-world/.vitepress/config.mts): the Markdown extensions, the custom elements, the code theme, the search, the
// French frame, and the page description taken from its lead.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { DefaultTheme, UserConfig } from "vitepress";
import { examplesPlugin } from "./markdown.ts";

export const REPO = "https://github.com/altasystem-ai/alta";

/** A page without a description in its front matter gets its lead (the first paragraph under its title), for search
 *  engines and link previews: the generated reference pages say their outcome there. */
export function descriptionFromLead(src: string): string | undefined {
  const body = src.replace(/^---\n[\s\S]*?\n---\n/, "").split(/^# .*$/m)[1] ?? "";
  const lead = body.split(/\n\s*\n/).map(p => p.trim()).find(p => p && !/^(<|```|\||#|- |!\[)/.test(p));
  if (!lead) return undefined;
  const text = lead.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[`*]/g, "").replace(/\s+/g, " ").trim();
  return text.length > 220 ? `${text.slice(0, 217).replace(/\s+\S*$/, "")}…` : text;
}

export const transformPageData: NonNullable<UserConfig["transformPageData"]> = (page, { siteConfig }) => {
  if (page.frontmatter.description || page.frontmatter.layout === "home") return;
  try {
    const d = descriptionFromLead(readFileSync(join(siteConfig.srcDir, page.relativePath), "utf8"));
    if (d) { page.description = d; page.frontmatter.description = d; }
  } catch { /* a page without a source file keeps the site's description */ }
};

export const searchFr = {
  button: { buttonText: "Rechercher", buttonAriaLabel: "Rechercher" },
  modal: {
    displayDetails: "Afficher le détail", resetButtonTitle: "Effacer", backButtonTitle: "Fermer la recherche",
    noResultsText: "Aucun résultat pour", footer: { selectText: "choisir", navigateText: "parcourir", closeText: "fermer" },
  },
};

/** The words of the default theme, in French. */
export const frThemeWords: DefaultTheme.Config = {
  outline: { level: [2, 3], label: "Sur cette page" },
  docFooter: { prev: "Page précédente", next: "Page suivante" },
  darkModeSwitchLabel: "Apparence", lightModeSwitchTitle: "Passer en clair", darkModeSwitchTitle: "Passer en sombre",
  sidebarMenuLabel: "Menu", returnToTopLabel: "Haut de page", langMenuLabel: "Langue", skipToContentLabel: "Aller au contenu",
  notFound: { title: "Page introuvable", quote: "Cette page n'existe pas, ou plus.", linkLabel: "Accueil", linkText: "Retour à l'accueil" },
};

/** The UI components are Custom Elements (alta-*): Vue leaves them to the browser. */
export const vue = { template: { compilerOptions: { isCustomElement: (tag: string) => tag.startsWith("alta-") } } };

/** One dark theme: code sits on a dark panel in both modes. `extra` adds a site's own Markdown rules. */
export const markdown = (extra?: (md: Parameters<NonNullable<NonNullable<UserConfig["markdown"]>["config"]>>[0]) => void): UserConfig["markdown"] => ({
  theme: "github-dark",
  config: md => { md.use(examplesPlugin); extra?.(md); },
});

export const head = (base: string, siteName: string): UserConfig["head"] => [
  ["link", { rel: "icon", type: "image/svg+xml", href: `${base}favicon.svg` }],
  ["meta", { name: "theme-color", content: "#ffffff", media: "(prefers-color-scheme: light)" }],
  ["meta", { name: "theme-color", content: "#000000", media: "(prefers-color-scheme: dark)" }],
  ["meta", { property: "og:site_name", content: siteName }],
];
