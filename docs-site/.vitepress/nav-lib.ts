// How a navigation is declared and rendered, shared by the spaces of the docs (docs-site/.vitepress/nav.ts,
// docs-world/.vitepress/nav.ts, docs-company/.vitepress/nav.ts). A site is a list of SECTIONS: each one is a tab of the top bar and a sidebar for its
// pages. Paths are written without the language prefix; the French site puts /fr/ in front of each, except the pages
// a site generates in English only. An absolute address (https://…) is left as is: it leads to another space or
// another host (docs-site/scripts/sites.mjs says how a link between spaces is written).
import type { DefaultTheme } from "vitepress";

export type Lang = "en" | "fr";
export type L = { en: string; fr: string };
export interface Item { text: L; link?: string; items?: Item[]; collapsed?: boolean; badge?: L }
/** A top-level section: its tab in the top bar (`link`, active on `match`; none when `tab` is false) and the sidebar of the pages under `prefixes`. */
export interface Section { id: string; text: L; link: string; match: string; prefixes: string[]; groups: Item[]; tab?: boolean }

export const t = (en: string, fr: string): L => ({ en, fr });

/** The navigation of one site: `enOnly` matches the paths generated in English only (no /fr/ in front). */
export function makeNav(sections: Section[], enOnly: RegExp) {
  const at = (lang: Lang, link: string) => (lang === "fr" && !enOnly.test(link) && !/^https?:/.test(link) ? `/fr${link}` : link);
  const render = (items: Item[], lang: Lang): DefaultTheme.SidebarItem[] => items.map(i => ({
    text: i.text[lang], ...(i.link ? { link: at(lang, i.link) } : {}), ...(i.collapsed !== undefined ? { collapsed: i.collapsed } : {}),
    ...(i.items ? { items: render(i.items, lang) } : {}),
  }));
  return {
    nav: (lang: Lang): DefaultTheme.NavItem[] => sections.filter(n => n.tab !== false).map(n => ({ text: n.text[lang], link: at(lang, n.link), activeMatch: n.match })),
    /** One sidebar per section; VitePress takes the longest prefix that matches. */
    sidebar: (lang: Lang): DefaultTheme.SidebarMulti => {
      const p = lang === "fr" ? "/fr" : "";
      return Object.fromEntries(sections.flatMap(s => s.prefixes.map(prefix => [`${p}${prefix}`, render(s.groups, lang)])));
    },
    /** Every page the navigation names, without language prefix (for the tests and the stub pages). */
    allLinks: (): string[] => {
      const out: string[] = [];
      const walk = (items: Item[]) => items.forEach(i => { if (i.link) out.push(i.link); if (i.items) walk(i.items); });
      walk(sections.flatMap(s => s.groups));
      return [...new Set(out)];
    },
  };
}
