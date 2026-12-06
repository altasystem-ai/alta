<script setup lang="ts">
// A copy button, always visible (not on hover), with a spoken confirmation.
import { computed, ref } from "vue";
import { useData } from "vitepress";

const props = defineProps<{ text: string; label?: string }>();
const { lang } = useData();
const fr = computed(() => lang.value === "fr");
const done = ref(false);
async function copy() {
  try { await navigator.clipboard.writeText(props.text); } catch { /* the text stays selectable */ }
  done.value = true;
  setTimeout(() => (done.value = false), 1800);
}
</script>

<template>
  <button type="button" class="alta-copy" :class="{ done }" @click="copy" :aria-label="label ?? (fr ? 'Copier' : 'Copy')">
    <span aria-live="polite">{{ done ? (fr ? "Copié" : "Copied") : (label ?? (fr ? "Copier" : "Copy")) }}</span>
  </button>
</template>
