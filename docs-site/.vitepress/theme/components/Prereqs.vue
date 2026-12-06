<script setup lang="ts">
// "Before you begin": the time it takes and what you need, the same shape on every page.
import { computed } from "vue";
import { useData } from "vitepress";

defineProps<{ time?: string }>();
const { lang } = useData();
const fr = computed(() => lang.value === "fr");
</script>

<template>
  <section class="alta-prereqs" :aria-label="fr ? 'Avant de commencer' : 'Before you begin'">
    <p class="alta-prereqs-title">
      {{ fr ? "Avant de commencer" : "Before you begin" }}
      <span v-if="time" class="alta-prereqs-time">{{ time }}</span>
    </p>
    <slot />
  </section>
</template>
