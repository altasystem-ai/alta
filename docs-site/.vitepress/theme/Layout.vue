<script setup lang="ts">
// The default layout, plus the page's type and layout as classes (`alta-split` widens the page for the code panel)
// and "Copy page" above each doc page, for an agent.
import DefaultTheme from "vitepress/theme";
import { computed } from "vue";
import { useData } from "vitepress";
import CopyPage from "./components/CopyPage.vue";

const { frontmatter, page } = useData();
const classes = computed(() => [
  `alta-type-${frontmatter.value.type ?? "page"}`,
  frontmatter.value.split ? "alta-split" : "",
  frontmatter.value.layout === "home" ? "alta-home" : "",
]);
const isHome = computed(() => frontmatter.value.layout === "home");
const showCopy = computed(() => !isHome.value && !page.value.isNotFound && frontmatter.value.copy !== false);
</script>

<template>
  <div class="alta-root" :class="classes">
    <DefaultTheme.Layout>
      <template #doc-before><CopyPage v-if="showCopy" /></template>
    </DefaultTheme.Layout>
  </div>
</template>
