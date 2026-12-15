// Which space of the documentation a page is on, read from its site's base (docs-site/scripts/sites.mjs lists the
// spaces), for the components that link to a page of another space and for the product switcher.
import { withBase } from "vitepress";
// @ts-ignore: a plain ESM script of the docs
import { SPACES, linkTarget, pathOf, spaceOfPath } from "../../scripts/sites.mjs";

export interface Space {
  id: string; dir: string; base: string; name: { en: string; fr: string }; title: string; label: string | null;
  langs: string[]; tone: string; accent: { light: string; lightHover: string; dark: string; darkHover: string } | null;
  lost?: { link: string; en: string; fr: string }[];
}
export const spaces = SPACES as Space[];
/** The standard pages the World space holds (the others are in the global space). */
export const WORLD_STANDARD_PAGES = ["quests", "onboarding", "cinematics", "universe", "mission", "chart-extension"];

/** The id of the space a site is, from its base ("/" is the global space, "/world/" the World space). */
export const spaceOfBase = (base: string): string => (spaceOfPath(base) as Space).id;

/** The path of `path` (with its language prefix) in the space `on`, from a page of the space `self`. A path of another
 *  space is followed by a full page load (theme/index.ts). */
export function hrefOn(self: string, on: string, path: string): string {
  return on === self ? withBase(path) : `${pathOf(on)}${path}`;
}

/** A link written in a page of `self` (a path of this space, of another product, or an address of the site; see
 *  sites.mjs) -> its path on the site. Any other link is left as it is. */
export function hrefOf(self: string, link: string): string {
  const t = linkTarget(self, link) as { space: string; path: string } | undefined;
  return t ? t.path : withBase(link);
}
