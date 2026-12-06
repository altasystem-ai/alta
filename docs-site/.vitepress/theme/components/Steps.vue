<script setup lang="ts">
// Numbered steps. On a wide screen each step is a row: the prose on the left, its code on the right, sticky while the
// step is read; the step being read is marked active. Under 1200 px the code falls under its step.
import { onBeforeUnmount, onMounted, ref } from "vue";

const root = ref<HTMLElement | null>(null);
let io: IntersectionObserver | undefined;
onMounted(() => {
  const steps = [...(root.value?.querySelectorAll<HTMLElement>(":scope > .alta-step") ?? [])];
  if (!steps.length || !("IntersectionObserver" in window)) return;
  const mark = (el: Element) => steps.forEach(s => s.classList.toggle("is-active", s === el));
  io = new IntersectionObserver(entries => {
    const seen = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
    if (seen[0]) mark(seen[0].target);
  }, { rootMargin: "-30% 0px -60% 0px" });
  steps.forEach(s => io!.observe(s));
  root.value?.classList.add("is-live");
  mark(steps[0]);
});
onBeforeUnmount(() => io?.disconnect());
</script>

<template>
  <ol ref="root" class="alta-steps"><slot /></ol>
</template>
