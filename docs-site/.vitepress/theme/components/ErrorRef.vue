<script setup lang="ts">
// A link to a rule of `alta lint`: <ErrorRef id="step.kind" /> → the rule's anchor on the errors page, with its
// summary as a tooltip. The rules come from the SDK (docs-site/.generated/rules.json); an unknown id fails the tests.
// The errors page is on the Alta OS docs: from the World docs the link goes there (theme/site.ts).
import { computed } from "vue";
import { useData } from "vitepress";
import { hrefOn, type AltaSite } from "../site.ts";
import rules from "../../../.generated/rules.json";

const props = defineProps<{ id: string }>();
const { lang, theme } = useData();
const rule = computed(() => (rules as { id: string; summary: string }[]).find(r => r.id === props.id));
const href = computed(() => hrefOn((theme.value as { altaSite?: AltaSite }).altaSite, "docs", `${lang.value === "fr" ? "/fr" : ""}/reference/errors#${props.id.replace(/\./g, "-")}`));
</script>

<template>
  <a class="alta-errorref" :href="href" :title="rule?.summary"><code>{{ id }}</code></a>
</template>
