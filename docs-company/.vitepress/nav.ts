// The navigation of the Alta Company space, declared once for both languages, with the helpers of the global space
// (docs-site/.vitepress/nav-lib.ts). The space holds its home page only for now: its sections arrive with the product.
// Every public page is listed here once it exists: tests/docs-spaces.test.ts reads the built site, and a page that no
// link reaches is an orphan.
import { makeNav, type Section } from "../../docs-site/.vitepress/nav-lib.ts";

export type { Lang } from "../../docs-site/.vitepress/nav-lib.ts";

export const SECTIONS: Section[] = [];

export const { nav, sidebar, allLinks } = makeNav(SECTIONS, /^$/);
