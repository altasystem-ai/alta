<script setup lang="ts">
// "Copy page" for an agent: the page as clean Markdown (built next to its HTML, see scripts/llms.mjs), copied to the
// clipboard, or opened as is.
import { computed, ref } from "vue";
import { useData, withBase } from "vitepress";

const { lang, page } = useData();
const fr = computed(() => lang.value === "fr");
const md = computed(() => withBase(`/${page.value.relativePath}`));
const state = ref<"" | "done" | "failed">("");

async function copy() {
  try {
    const r = await fetch(md.value);
    if (!r.ok) throw new Error(String(r.status));
    await navigator.clipboard.writeText(await r.text());
    state.value = "done";
  } catch { state.value = "failed"; }
  setTimeout(() => (state.value = ""), 2500);
}
</script>

<template>
  <div class="alta-copypage">
    <button type="button" @click="copy" :aria-live="'polite'">
      {{ state === "done" ? (fr ? "Copiée" : "Copied") : state === "failed" ? (fr ? "Copie impossible" : "Could not copy") : (fr ? "Copier la page" : "Copy page") }}
    </button>
    <a :href="md" target="_blank" rel="noopener">{{ fr ? "En Markdown" : "View as Markdown" }}</a>
  </div>
</template>
