// The Alta docs theme, shared by every space of the documentation (docs-site/scripts/sites.mjs): VitePress' default
// theme with Alta's brand (pure black dark mode, a light-blue accent, or the space's own accent), a calm light mode, a
// dark code panel, two-column pages with sticky code, the product switcher, and the components of the docs.
import DefaultTheme from "vitepress/theme";
import type { Theme } from "vitepress";
import Layout from "./Layout.vue";
import Callout from "./components/Callout.vue";
import Steps from "./components/Steps.vue";
import Step from "./components/Step.vue";
import Prereqs from "./components/Prereqs.vue";
import NextSteps from "./components/NextSteps.vue";
import TryIt from "./components/TryIt.vue";
import CopyButton from "./components/CopyButton.vue";
import ErrorRef from "./components/ErrorRef.vue";
import BeforeAfter from "./components/BeforeAfter.vue";
import ToolTabs from "./components/ToolTabs.vue";
import FieldTable from "./components/FieldTable.vue";
import StandardRules from "./components/StandardRules.vue";
import HeroTerminal from "./components/HeroTerminal.vue";
// Hanken Grotesk is bundled with the site (no request to a font host): the weights the theme draws (450 reads as 500,
// 550 and 620 as 600, 650 as 700), each split by alphabet so a page only loads what it shows.
import "@fontsource/hanken-grotesk/400.css";
import "@fontsource/hanken-grotesk/500.css";
import "@fontsource/hanken-grotesk/600.css";
import "@fontsource/hanken-grotesk/700.css";
import "./tokens.css";
import "./reading.css";
import "./code.css";
import "./home.css";
import "./components.css";
import "./spaces.css";
// @ts-ignore: a plain ESM script of the docs
import { spaceOfPath } from "../../scripts/sites.mjs";

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app, router, siteData }) {
    for (const [name, c] of Object.entries({ Callout, Steps, Step, Prereqs, NextSteps, TryIt, CopyButton, ErrorRef, BeforeAfter, ToolTabs, FieldTable, StandardRules, HeroTerminal })) app.component(name, c);
    // Each space is a site of its own: a link to another space is a full page load, not a route of this one.
    if (typeof window !== "undefined") {
      const self = spaceOfPath(siteData.value.base).id;
      router.onBeforeRouteChange = (to: string) => {
        if (spaceOfPath(new URL(to, location.href).pathname).id === self) return;
        location.assign(to);
        return false;
      };
    }
  },
} satisfies Theme;
