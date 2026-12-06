<script setup lang="ts">
// One step: a title in the imperative, two to four sentences, and its code (slot `code`) in the panel.
import { computed, useSlots } from "vue";

const props = defineProps<{ title: string; id?: string }>();
const slots = useSlots();
const anchor = computed(() => props.id ?? props.title.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
</script>

<template>
  <li class="alta-step" :class="{ 'has-code': !!slots.code }" :id="anchor">
    <div class="alta-step-text">
      <h2 class="alta-step-title" :id="`${anchor}-title`"><a class="header-anchor" :href="`#${anchor}`" aria-hidden="true" tabindex="-1">#</a>{{ title }}</h2>
      <slot />
    </div>
    <div v-if="slots.code" class="alta-step-code"><div class="alta-step-code-inner"><slot name="code" /></div></div>
  </li>
</template>
