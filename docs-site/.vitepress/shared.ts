// What the spaces of the documentation share in their VitePress config (docs-site/.vitepress/config.mts, and the
// config of each product space, docs-world/ and docs-company/): the Markdown extensions, the links between spaces,
// the space's accent, the custom elements, the code theme, the search, the French frame, the page description
// taken from its lead, the hints for an agent in every page's head (its Markdown twin, the space's llms.txt) and the
// pages the 404 page lists. The spaces themselves are listed in docs-site/scripts/sites.mjs.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type MarkdownIt from "markdown-it";
import type { DefaultTheme, HeadConfig, UserConfig } from "vitepress";
import { examplesPlugin } from "./markdown.ts";
// @ts-ignore: plain ESM scripts of the docs
import { ORIGIN, linkTarget, pathOf, spaceById } from "../scripts/sites.mjs";
// @ts-ignore
import { descriptionFromLead as leadOf, sourceOf } from "../scripts/lib.mjs";
import { NOT_FOUND_WORDS, notFoundLinks, type Lost } from "./theme/not-found.ts";

export const REPO = "https://github.com/altasystem-ai/alta";

/** A page without a description in its front matter gets its lead (the first paragraph under its title), for search
 *  engines and link previews: the generated reference pages say their outcome there (scripts/lib.mjs, which the
 *  index for agents and the audit read too). */
export const descriptionFromLead: (src: string) => string | undefined = leadOf;

/**
 * Every page says where its Markdown twin is (scripts/llms.mjs writes it next to the HTML): an agent that reads the
 * HTML finds `<link rel="alternate" type="text/markdown">` in the head and asks for the Markdown next. It is part of
 * the page's data (`frontmatter.head`), not of a build hook, so that it follows the reader from page to page. A path
 * of the site, as every link of a page is: the page loads nothing from another host. Then the description, from the
 * lead when the front matter has none.
 */
export const transformPageData: NonNullable<UserConfig["transformPageData"]> = (page, { siteConfig }) => {
  if (!page.isNotFound && page.relativePath.endsWith(".md")) {
    const twin: HeadConfig = ["link", { rel: "alternate", type: "text/markdown", href: `${siteConfig.site.base}${page.relativePath}` }];
    page.frontmatter.head = [...(page.frontmatter.head ?? []), twin];
  }
  if (page.frontmatter.description || page.frontmatter.layout === "home") return;
  try {
    const d = descriptionFromLead(readFileSync(join(siteConfig.srcDir, page.relativePath), "utf8"));
    if (d) { page.description = d; page.frontmatter.description = d; }
  } catch { /* a page without a source file keeps the site's description */ }
};

/**
 * For a space's `themeConfig`: the pages its 404 page lists (theme/components/NotFound.vue), those of its `lost` list
 * (sites.mjs) that exist today. A page still to be written is listed the day its file is there, and the 404 page never
 * holds a dead link.
 */
export const lostPages = (id: string): { lost: Lost[] } => ({
  lost: ((spaceById(id).lost ?? []) as Lost[]).filter(l => { const t = linkTarget(id, l.link); return !!t && !!sourceOf(t.path); }),
});

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/**
 * For a space's `transformHtml`: VitePress writes 404.html with an empty page and renders it in the browser, so a
 * reader without scripts (an agent that fetches the address it guessed) would get nothing. This writes the 404 page's
 * words and links into 404.html itself, in the language the file is in. The host still answers 404: the file is the
 * body of that answer, and nothing in it redirects. Where scripts run the copy is hidden, then removed (NotFound.vue).
 */
export const notFoundHtml = (id: string): NonNullable<UserConfig["transformHtml"]> => (code, _file, ctx) => {
  if (ctx.page !== "404.md") return;
  const w = NOT_FOUND_WORDS.en, l = notFoundLinks(id, "en", lostPages(id).lost);
  const block = `<div id="alta-404-static" class="alta-notfound"><p class="alta-notfound-code">404</p><h1 class="alta-notfound-title">${esc(w.title)}</h1>`
    + `<p class="alta-notfound-lead">${esc(w.lead)}</p><ul class="alta-notfound-list">`
    + l.pages.map(p => `<li><a href="${esc(p.href)}">${esc(p.text)}</a></li>`).join("")
    + `<li><a href="${esc(l.llms)}">llms.txt</a>${esc(w.llms)}</li></ul><p class="alta-notfound-home"><a href="${esc(l.home)}">${esc(w.home)}</a></p></div>`;
  if (!code.includes('<div id="app"></div>')) throw new Error("docs: 404.html has no empty #app to put the list of pages before");
  return code.replace('<div id="app"></div>', `${block}\n    <div id="app"></div>`);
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

/** The head of every page of a space, its 404 page included. The second link is for an agent: the space's llms.txt
 *  (the index of its pages as Markdown), next to the page's own Markdown twin (transformPageData). */
export const head = (base: string, siteName: string, space = "docs"): UserConfig["head"] => [
  ["link", { rel: "icon", type: "image/svg+xml", href: `${base}favicon.svg` }],
  ["link", { rel: "llms-txt", type: "text/plain", href: `${base}llms.txt`, title: "llms.txt: every page of these docs as Markdown, for an agent" }],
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
