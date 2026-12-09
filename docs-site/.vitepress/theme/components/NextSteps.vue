<script setup lang="ts">
// "What's next": three cards at most, each with its kind of page (guide, concept, reference).
import { computed } from "vue";
import { useData } from "vitepress";
import { hrefOf, spaceOfBase } from "../site.ts";

const props = defineProps<{ items: { title: string; text: string; link: string; kind?: string }[] }>();
const { lang, site } = useData();
const fr = computed(() => lang.value === "fr");
const KIND: Record<string, [string, string]> = { guide: ["Guide", "Guide"], concept: ["Concept", "Concept"], reference: ["Reference", "Référence"], tutorial: ["Tutorial", "Tutoriel"] };
const cards = computed(() => props.items.slice(0, 3).map(i => ({ ...i, href: hrefOf(spaceOfBase(site.value.base), i.link), label: i.kind ? KIND[i.kind]?.[fr.value ? 1 : 0] ?? i.kind : "" })));
</script>

<template>
  <section class="alta-next" :aria-label="fr ? 'Et ensuite' : 'What\'s next'">
    <h2 class="alta-next-title">{{ fr ? "Et ensuite" : "What's next" }}</h2>
    <div class="alta-next-grid">
      <a v-for="c in cards" :key="c.link" class="alta-card" :href="c.href">
        <span v-if="c.label" class="alta-card-kind">{{ c.label }}</span>
        <span class="alta-card-title">{{ c.title }}</span>
        <span class="alta-card-text">{{ c.text }}</span>
      </a>
    </div>
  </section>
</template>
