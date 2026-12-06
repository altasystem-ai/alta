<script setup lang="ts">
// A link to a rule of `alta lint`: <ErrorRef id="step.kind" /> → the rule's anchor on the errors page, with its
// summary as a tooltip. The rules come from the SDK (docs-site/.generated/rules.json); an unknown id fails the tests.
import { computed } from "vue";
import { useData, withBase } from "vitepress";
import rules from "../../../.generated/rules.json";

const props = defineProps<{ id: string }>();
const { lang } = useData();
const rule = computed(() => (rules as { id: string; summary: string }[]).find(r => r.id === props.id));
const href = computed(() => withBase(`${lang.value === "fr" ? "/fr" : ""}/reference/errors#${props.id.replace(/\./g, "-")}`));
</script>

<template>
  <a class="alta-errorref" :href="href" :title="rule?.summary"><code>{{ id }}</code></a>
</template>
