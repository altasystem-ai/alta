// What the spaces of the documentation share in their VitePress config (docs-site/.vitepress/config.mts, and the
// config of each product space, docs-world/ and docs-company/): the Markdown extensions, the links between spaces,
// the space's accent, the custom elements, the code theme, the search, the French frame, and the page description
// taken from its lead. The spaces themselves are listed in docs-site/scripts/sites.mjs.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type MarkdownIt from "markdown-it";
import type { DefaultTheme, UserConfig } from "vitepress";
import { examplesPlugin } from "./markdown.ts";
// @ts-ignore: plain ESM scripts of the docs
import { ORIGIN, linkTarget, pathOf, spaceById } from "../scripts/sites.mjs";
// @ts-ignore
import { sourceOf } from "../scripts/lib.mjs";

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

/**
 * The links of a page of the space `self`, as the site serves them (sites.mjs says how a link to another space is
 * written). A Markdown link to another space keeps its path on the site (VitePress would put this space's base in
 * front of it) and is recorded for the dead-link check, which asks crossSpaceLink; an address of the site that is a
 * page of this space becomes its path. A raw HTML link (`<a href="/guides/">` on a home page) gets the same treatment,
 * and this space's base, as Markdown links do. VitePress leaves raw HTML alone, so the tests check those links.
 */
export function spaceLinks(self: string) {
  return (md: MarkdownIt) => {
    const html = (s: string) => s.replace(/(\shref=")([^"]*)"/g, (all, pre, href) => { const t = linkTarget(self, href); return t ? `${pre}${t.path}"` : all; });
    md.core.ruler.push("alta-space-html-links", state => {
      for (const tok of state.tokens) {
        if (tok.type === "html_block") tok.content = html(tok.content);
        for (const c of tok.children ?? []) if (c.type === "html_inline") c.content = html(c.content);
      }
    });
    const vitepress = md.renderer.rules.link_open!;
    md.renderer.rules.link_open = (tokens, idx, options, env, renderer) => {
      const tok = tokens[idx];
      const href = tok.attrGet("href");
      const t = href && tok.attrGet("class") !== "header-anchor" ? linkTarget(self, href) : undefined;
      if (t && t.space !== self) {
        tok.attrSet("href", t.path);
        (env.links ||= []).push(`${ORIGIN}${t.path}`);
        return renderer.renderToken(tokens, idx, options);
      }
      if (t && href!.startsWith(ORIGIN)) tok.attrSet("href", t.path.slice(pathOf(self).length) || "/");
      return vitepress(tokens, idx, options, env, renderer);
    };
  };
}

/** For the dead-link check (ignoreDeadLinks): a link to another space is fine when that space has the page. */
export const crossSpaceLink = (url: string) => url.startsWith(`${ORIGIN}/`) && !!sourceOf(url.slice(ORIGIN.length).replace(/(^|\/)index$/, "$1"));

/** One dark theme: code sits on a dark panel in both modes. `extra` adds a site's own Markdown rules. */
export const markdown = (extra?: (md: Parameters<NonNullable<NonNullable<UserConfig["markdown"]>["config"]>>[0]) => void): UserConfig["markdown"] => ({
  theme: "github-dark",
  config: md => { md.use(examplesPlugin); extra?.(md); },
});

/**
 * A space's accent, through the design tokens of theme/tokens.css: the link and accent colours and the brand colours
 * of the default theme that derive from them, in light and dark mode. Empty for a space without an accent (the
 * global space keeps the theme's blue). `html:root` and `html.dark:root` outrank the tokens' `:root` and `.dark`.
 */
export function accentCss(id: string): string {
  const a = spaceById(id).accent as { light: string; lightHover: string; dark: string; darkHover: string } | null;
  if (!a) return "";
  const vars = (c: string, hover: string, soft: string, line: string) => [
    `--alta-link:${c}`, `--alta-accent:${c}`, `--alta-accent-soft:${c}${soft}`, `--alta-accent-line:${c}${line}`, `--alta-step:${c}`,
    `--alta-note:${c}`, `--alta-note-bg:${c}0d`, `--vp-c-brand-1:${c}`, `--vp-c-brand-2:${hover}`, `--vp-c-brand-3:${c}`, `--vp-c-brand-soft:${c}${soft}`,
    `--docsearch-primary-color:${c}`, `--vp-local-search-highlight-bg:${c}${soft}`, `--vp-local-search-highlight-text:${c}`,
  ].join(";");
  return `html:root{${vars(a.light, a.lightHover, "12", "40")}}html.dark:root{${vars(a.dark, a.darkHover, "14", "4d")}}`;
}

export const head = (base: string, siteName: string, space = "docs"): UserConfig["head"] => [
  ["link", { rel: "icon", type: "image/svg+xml", href: `${base}favicon.svg` }],
  ["meta", { name: "theme-color", content: "#ffffff", media: "(prefers-color-scheme: light)" }],
  ["meta", { name: "theme-color", content: "#000000", media: "(prefers-color-scheme: dark)" }],
  ["meta", { property: "og:site_name", content: siteName }],
  ...(accentCss(space) ? [["style", { id: "alta-space-accent" }, accentCss(space)] as [string, Record<string, string>, string]] : []),
];

/** The site title of a space in the top bar: the global space's title, or "Alta" and the product's label. */
export const siteTitle = (id: string): string => {
  const s = spaceById(id);
  return s.label ? `Alta <span class="alta-space-label">${s.label}</span>` : s.title;
};
