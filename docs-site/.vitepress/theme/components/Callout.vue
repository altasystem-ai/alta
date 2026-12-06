<script setup lang="ts">
// Four kinds of callout, no decorative "info": note, tip, warning, soon (not shipped yet). Two per page at most.
import { computed } from "vue";
import { useData } from "vitepress";

const props = defineProps<{ type?: "note" | "tip" | "warning" | "soon"; title?: string }>();
const { lang } = useData();
const LABELS = {
  en: { note: "Note", tip: "Tip", warning: "Warning", soon: "Coming soon" },
  fr: { note: "Note", tip: "Astuce", warning: "Attention", soon: "Bientôt" },
};
/** One line icon per kind (16 px grid, stroked with the kind's colour). */
const ICONS = {
  note: "M8 7.25v4M8 4.9v.1M14.25 8A6.25 6.25 0 1 1 1.75 8a6.25 6.25 0 0 1 12.5 0Z",
  tip: "M6 12.5h4M6.5 14.5h3M8 1.75a4.25 4.25 0 0 0-2.5 7.7c.3.22.5.57.5.95v.1h4v-.1c0-.38.2-.73.5-.95A4.25 4.25 0 0 0 8 1.75Z",
  warning: "M8 6v3.25M8 11.4v.1M6.9 2.4 1.6 11.6A1.25 1.25 0 0 0 2.7 13.5h10.6a1.25 1.25 0 0 0 1.1-1.9L9.1 2.4a1.25 1.25 0 0 0-2.2 0Z",
  soon: "M8 4.5V8l2.25 1.5M14.25 8A6.25 6.25 0 1 1 1.75 8a6.25 6.25 0 0 1 12.5 0Z",
};
const kind = computed(() => props.type ?? "note");
const label = computed(() => props.title ?? LABELS[lang.value === "fr" ? "fr" : "en"][kind.value]);
</script>

<template>
  <aside class="alta-callout" :class="`is-${kind}`" role="note" :aria-label="label">
    <svg class="alta-callout-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="ICONS[kind]" /></svg>
    <div>
      <p class="alta-callout-title">{{ label }}</p>
      <div class="alta-callout-body"><slot /></div>
    </div>
  </aside>
</template>
