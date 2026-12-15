<script setup lang="ts">
// The default layout, plus the page's type and layout as classes (`alta-split` widens the page for the code panel),
// the space as a class (`alta-space-world`; `alta-product` in a product space), the product switcher in the top bar
// of every space, "Copy page" above each doc page, for an agent, and the 404 page with the pages most often wanted.
import DefaultTheme from "vitepress/theme";
import { computed } from "vue";
import { useData } from "vitepress";
import CopyPage from "./components/CopyPage.vue";
import NotFound from "./components/NotFound.vue";
import SpaceSwitcher from "./components/SpaceSwitcher.vue";
import { spaceOfBase } from "./site.ts";

const { frontmatter, page, site } = useData();
const space = computed(() => spaceOfBase(site.value.base));
const classes = computed(() => [
  `alta-type-${frontmatter.value.type ?? "page"}`,
  frontmatter.value.split ? "alta-split" : "",
  frontmatter.value.layout === "home" ? "alta-home" : "",
  `alta-space-${space.value}`,
  space.value === "docs" ? "" : "alta-product",
]);
const isHome = computed(() => frontmatter.value.layout === "home");
const showCopy = computed(() => !isHome.value && !page.value.isNotFound && frontmatter.value.copy !== false);
</script>

<template>
  <div class="alta-root" :class="classes">
    <DefaultTheme.Layout>
      <template #nav-bar-content-before><SpaceSwitcher /></template>
      <template #doc-before><CopyPage v-if="showCopy" /></template>
      <template #not-found><NotFound /></template>
    </DefaultTheme.Layout>
  </div>
</template>
