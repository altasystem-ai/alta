<script setup lang="ts">
// Tabs over code: CLI / JSON / TypeScript SDK / MCP, the head of one dark panel. The reader's choice is remembered (localStorage "alta-tool") and applied to every set of
// tabs on this page and the next ones; a tab missing here falls back to the first. Arrow keys move between tabs.
import { computed, onMounted, ref, useId, useSlots } from "vue";

const KEY = "alta-tool";
const ORDER = ["cli", "json", "sdk", "mcp"] as const;
const NAMES: Record<string, string> = { cli: "CLI", json: "JSON", sdk: "TypeScript SDK", mcp: "MCP" };
const slots = useSlots();
const tabs = computed(() => ORDER.filter(t => slots[t]));
const current = ref<string>(tabs.value[0]);
const uid = `tt${useId()}`;

function pick(t: string, remember = true) {
  current.value = t;
  if (remember) {
    try { localStorage.setItem(KEY, t); } catch { /* private mode */ }
    window.dispatchEvent(new CustomEvent(KEY, { detail: t }));
  }
}
function key(e: KeyboardEvent, i: number) {
  const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
  if (!d) return;
  const n = tabs.value[(i + d + tabs.value.length) % tabs.value.length];
  pick(n);
  (document.getElementById(`${uid}-${n}`) as HTMLElement | null)?.focus();
}
onMounted(() => {
  let saved: string | null = null;
  try { saved = localStorage.getItem(KEY); } catch { /* private mode */ }
  if (saved && tabs.value.includes(saved as never)) current.value = saved;
  window.addEventListener(KEY, e => { const t = (e as CustomEvent).detail; if (tabs.value.includes(t)) current.value = t; });
});
</script>

<template>
  <div class="alta-tooltabs">
    <div class="alta-tooltabs-list" role="tablist">
      <button v-for="(t, i) in tabs" :key="t" :id="`${uid}-${t}`" role="tab" type="button" :aria-selected="current === t"
        :tabindex="current === t ? 0 : -1" :aria-controls="`${uid}-${t}-panel`" @click="pick(t)" @keydown="key($event, i)">{{ NAMES[t] }}</button>
    </div>
    <div v-for="t in tabs" v-show="current === t" :key="t" :id="`${uid}-${t}-panel`" role="tabpanel" :aria-labelledby="`${uid}-${t}`"><slot :name="t" /></div>
  </div>
</template>
