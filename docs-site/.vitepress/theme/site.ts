// Which of the two docs sites a page is on, for the components that link to a page of the other one. Each site's
// config sets `altaSite` in its theme config: { self: "docs" | "world", docs: <Alta OS docs address>, world: <World docs
// address> } (both from docs-site/scripts/sites.mjs). A site without it is the Alta OS docs.
import { withBase } from "vitepress";

export interface AltaSite { self: "docs" | "world"; docs: string; world: string }
/** The standard pages the World docs hold (the others are on the Alta OS docs). */
export const WORLD_STANDARD_PAGES = ["quests", "onboarding", "cinematics", "universe", "mission"];

/** The address of `path` (with its language prefix) on `on`, seen from the site `site` describes. */
export function hrefOn(site: AltaSite | undefined, on: "docs" | "world", path: string): string {
  const self = site?.self ?? "docs";
  if (on === self) return withBase(path);
  return `${on === "docs" ? site?.docs : site?.world}${path}`;
}
