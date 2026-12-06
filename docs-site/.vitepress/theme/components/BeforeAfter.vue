<script setup lang="ts">
// Before / after: the faulty block and the fixed one side by side (stacked on a phone).
import { computed } from "vue";
import { useData } from "vitepress";

const { lang } = useData();
const fr = computed(() => lang.value === "fr");
</script>

<template>
  <div class="alta-beforeafter">
    <div class="alta-ba is-before"><p class="alta-ba-label">{{ fr ? "Avant" : "Before" }}</p><slot name="before" /></div>
    <div class="alta-ba is-after"><p class="alta-ba-label">{{ fr ? "Après" : "After" }}</p><slot name="after" /></div>
  </div>
</template>
