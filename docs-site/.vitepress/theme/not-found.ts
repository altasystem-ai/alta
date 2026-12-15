// The words and the links of a space's 404 page, in English and in French, for the two places that write them: the
// theme's component (components/NotFound.vue, what a browser shows) and the page's own HTML (../shared.ts,
// notFoundHtml: what a reader without scripts gets, an agent first of all). No import from the client here: the build
// reads this file too.
// @ts-ignore: a plain ESM script of the docs
import { linkTarget, pathOf, spaceById } from "../../scripts/sites.mjs";

/** A page a lost reader most likely wanted (SPACES[].lost in sites.mjs): its link as a page of the space writes it. */
export interface Lost { link: string; en: string; fr: string }
export type Lang = "en" | "fr";

export const NOT_FOUND_WORDS: Record<Lang, { title: string; lead: string; llms: string; home: string }> = {
  en: { title: "Page not found", lead: "No page is at this address. The pages asked for most:", llms: ": every page of these docs as Markdown, for an agent", home: "Back to the home page" },
  fr: { title: "Page introuvable", lead: "Aucune page à cette adresse. Les pages les plus demandées :", llms: " : toutes les pages de cette documentation, en Markdown, pour un agent", home: "Retour à l'accueil" },
};

const builds = (space: string, lang: Lang) => (spaceById(space).langs as string[]).includes(lang);

/** What the 404 page of the space `self` links to, in `lang`: the pages of `lost` (each href a path of the site, in the
 *  reader's language when the space it leads to is built in it), the space's llms.txt and its home. */
export function notFoundLinks(self: string, lang: Lang, lost: Lost[]) {
  const pages = lost.flatMap(l => {
    const t = linkTarget(self, l.link) as { space: string; path: string } | undefined;
    if (!t) return [];
    const local = t.path.slice(pathOf(t.space).length);
    return [{ href: lang === "fr" && builds(t.space, "fr") ? `${pathOf(t.space)}/fr${local}` : t.path, text: l[lang] }];
  });
  return { pages, llms: `${pathOf(self)}/llms.txt`, home: `${pathOf(self)}/${lang === "fr" && builds(self, "fr") ? "fr/" : ""}` };
}


