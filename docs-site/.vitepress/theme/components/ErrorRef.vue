<script setup lang="ts">
// A link to a rule of `alta lint`: <ErrorRef id="step.kind" /> → the rule's anchor on the errors page, with its
// summary as a tooltip. The rules come from the SDK (docs-site/.generated/rules.json); an unknown id fails the tests.
// Each rule's section is on the errors page of its space: the protocol's in the global space, an app's in its own
// (a link to another space goes there, theme/site.ts).
import { computed } from "vue";
import { useData } from "vitepress";
import { hrefOn, spaceOfBase } from "../site.ts";
import rules from "../../../.generated/rules.json";

const props = defineProps<{ id: string }>();
const { lang, site } = useData();
const rule = computed(() => (rules as { id: string; space: string; summary: string }[]).find(r => r.id === props.id));
const space = computed(() => (rule.value?.space && rule.value.space !== "protocol" ? rule.value.space : "docs"));
const href = computed(() => hrefOn(spaceOfBase(site.value.base), space.value, `${lang.value === "fr" ? "/fr" : ""}/reference/errors#${props.id.replace(/\./g, "-")}`));
</script>

<template>
  <a class="alta-errorref" :href="href" :title="rule?.summary"><code>{{ id }}</code></a>
</template>
