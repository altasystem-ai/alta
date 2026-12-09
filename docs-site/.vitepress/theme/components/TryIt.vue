<script setup lang="ts">
// "Try it": the `alta world dev` command to copy, what you should see, and the reminder that the demo writes nothing.
import { computed } from "vue";
import { useData, withBase } from "vitepress";
import CopyButton from "./CopyButton.vue";

const props = defineProps<{ cmd: string; shot?: string; alt?: string }>();
const { lang } = useData();
const fr = computed(() => lang.value === "fr");
const src = computed(() => (props.shot ? withBase(props.shot) : ""));
</script>

<template>
  <section class="alta-tryit" :aria-label="fr ? 'Essaie' : 'Try it'">
    <p class="alta-tryit-title">{{ fr ? "Essaie" : "Try it" }}</p>
    <div class="alta-cmd"><code><span class="alta-cmd-prompt" aria-hidden="true">$ </span>{{ cmd }}</code><CopyButton :text="cmd" /></div>
    <div class="alta-tryit-body"><slot /></div>
    <img v-if="src" class="alta-shot" :src="src" :alt="alt ?? ''" loading="lazy" />
    <p class="alta-tryit-note">{{ fr ? "Démo : rien n'est écrit sur ta machine." : "Demo: nothing is written on your machine." }}</p>
  </section>
</template>
