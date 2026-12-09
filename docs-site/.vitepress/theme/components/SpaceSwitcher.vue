<script setup lang="ts">
// The product switcher, in the top bar of every space: the global space ("Alta docs") and each product space, the
// current one marked. It is a disclosure button with a list of links: Enter or Space opens it, the arrow keys move
// through the links, Escape closes it and gives the focus back to the button, a click outside or a Tab out closes it.
// A link keeps the reader's language when the target space has it. The spaces come from docs-site/scripts/sites.mjs.
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import { useData } from "vitepress";
import { spaceOfBase, spaces } from "../site.ts";

const { site, lang } = useData();
const fr = computed(() => lang.value === "fr");
const self = computed(() => spaceOfBase(site.value.base));
const open = ref(false);
const root = ref<HTMLElement>();
const button = ref<HTMLButtonElement>();
const label = computed(() => (fr.value ? "Espaces de la documentation" : "Documentation spaces"));
const items = computed(() => spaces.map(s => ({
  id: s.id,
  name: s.name[fr.value ? "fr" : "en"],
  href: `${s.base}${fr.value && s.langs.includes("fr") ? "fr/" : ""}`,
  current: s.id === self.value,
  // The space's own accent, as a swatch (the global space: the theme's blue).
  style: { "--alta-swatch": s.accent?.light ?? "#0a64c8", "--alta-swatch-dark": s.accent?.dark ?? "#8ec8ff" },
})));

const links = () => [...(root.value?.querySelectorAll<HTMLAnchorElement>(".alta-spaces-link") ?? [])];
async function show(focus?: "first" | "last") {
  open.value = true;
  if (!focus) return;
  await nextTick();
  const l = links();
  (focus === "first" ? l[0] : l[l.length - 1])?.focus();
}
function hide(refocus = false) {
  open.value = false;
  if (refocus) button.value?.focus();
}
function onButtonKey(e: KeyboardEvent) {
  if (e.key === "ArrowDown") { e.preventDefault(); show("first"); }
  else if (e.key === "ArrowUp") { e.preventDefault(); show("last"); }
}
function onListKey(e: KeyboardEvent) {
  const l = links();
  const i = l.indexOf(document.activeElement as HTMLAnchorElement);
  const go = (n: number) => { e.preventDefault(); l[(n + l.length) % l.length]?.focus(); };
  if (e.key === "ArrowDown") go(i + 1);
  else if (e.key === "ArrowUp") go(i - 1);
  else if (e.key === "Home") go(0);
  else if (e.key === "End") go(l.length - 1);
}
function onKey(e: KeyboardEvent) { if (e.key === "Escape" && open.value) hide(true); }
function onFocusOut(e: FocusEvent) { if (open.value && !root.value?.contains(e.relatedTarget as Node | null)) hide(); }
function onDocClick(e: MouseEvent) { if (open.value && !root.value?.contains(e.target as Node)) hide(); }
onMounted(() => document.addEventListener("click", onDocClick));
onBeforeUnmount(() => document.removeEventListener("click", onDocClick));
</script>

<template>
  <div ref="root" class="alta-spaces" :class="{ 'is-open': open }" @keydown="onKey" @focusout="onFocusOut">
    <button
      ref="button" type="button" class="alta-spaces-button"
      :aria-expanded="open ? 'true' : 'false'" aria-controls="alta-spaces-list" :aria-label="label" :title="label"
      @click="open ? hide() : show()" @keydown="onButtonKey"
    >
      <svg class="alta-spaces-icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
        <rect x="1.5" y="1.5" width="5" height="5" rx="1.2" /><rect x="9.5" y="1.5" width="5" height="5" rx="1.2" />
        <rect x="1.5" y="9.5" width="5" height="5" rx="1.2" /><rect x="9.5" y="9.5" width="5" height="5" rx="1.2" />
      </svg>
      <svg class="alta-spaces-chevron" viewBox="0 0 12 12" width="10" height="10" aria-hidden="true" focusable="false"><path d="M2.5 4.5 6 8l3.5-3.5" /></svg>
    </button>
    <div v-show="open" id="alta-spaces-list" class="alta-spaces-panel" @keydown="onListKey">
      <p class="alta-spaces-title" aria-hidden="true">{{ label }}</p>
      <ul :aria-label="label">
        <li v-for="i in items" :key="i.id">
          <a :class="i.current ? 'alta-spaces-link is-current' : 'alta-spaces-link'" :href="i.href" :aria-current="i.current ? 'true' : undefined" :style="i.style" @click="hide()">
            <span class="alta-spaces-swatch" aria-hidden="true" />
            <span class="alta-spaces-name">{{ i.name }}</span>
            <svg v-if="i.current" class="alta-spaces-check" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M3.5 8.5 6.5 11.5 12.5 4.5" /></svg>
          </a>
        </li>
      </ul>
    </div>
  </div>
</template>
