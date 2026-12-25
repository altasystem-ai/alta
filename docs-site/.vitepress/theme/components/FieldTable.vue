<script setup lang="ts">
// The fields of one object of a standard: <FieldTable schema="alta.quests" object="step" />. Drawn from
// docs-site/.generated/fields/<schema>.json (gen-fields.mjs, from the JSON Schemas of the SDK). Each field has a
// stable anchor, `<object>-<field>`; a type that is another object links to its table. A list, not a table, so a
// phone never scrolls sideways. Descriptions are in English in both languages.
import { computed } from "vue";
import { useData } from "vitepress";
import { hrefOn, spaceOfBase, WORLD_STANDARD_PAGES } from "../site.ts";

interface Field {
  name: string; anchor: string; depth: number; type: string; ref?: string; nullable?: boolean; perOs?: boolean;
  required: boolean; description: string; values?: unknown[]; bounds?: string; default?: unknown; when?: string;
}
interface Doc { schema: string; objects: { object: string; anchor: string; description: string; fields: Field[] }[] }

const files = import.meta.glob<Doc>("../../../.generated/fields/*.json", { eager: true, import: "default" });
const props = defineProps<{ schema: string; object: string; only?: string }>();
const { lang, site } = useData();
const fr = computed(() => lang.value === "fr");

/** The page that holds the table of each object a type can name. */
const PAGE: Record<string, string> = {
  step: "quests", input: "quests", argValue: "quests", quest: "quests", act: "quests", skill: "quests", branch: "quests", fragment: "quests",
  support: "support", beat: "onboarding", screens: "onboarding", onboarding: "onboarding", shot: "cinematics", scene: "cinematics", cinematics: "cinematics",
  glyph: "universe", layer: "universe", link: "universe", art: "universe", universe: "universe",
  chart: "chart", "core-agent": "chart", "core-plugin": "chart", "core-need": "chart", "core-question": "chart", "core-automation": "chart", "core-check": "chart", part: "chart", value: "chart", signin: "chart", agent: "chart", automation: "chart", chartEvent: "chart", threadPeer: "chart", threadTask: "chart", service: "chart", hook: "chart", alive: "chart", repair: "chart", catalog: "chart", license: "chart", text2: "chart", worldExtension: "chart-extension", when: "chart", check: "chart", need: "chart", resources: "chart",
};

const doc = computed(() => Object.entries(files).find(([p]) => p.endsWith(`/${props.schema}.json`))?.[1]);
const obj = computed(() => {
  const o = doc.value?.objects.find(x => x.object === props.object);
  return o && props.only ? { ...o, fields: o.fields.filter(f => f.name === props.only || f.name.startsWith(`${props.only}.`)) } : o;
});
const L = computed(() => fr.value
  ? { required: "requis", optional: "facultatif", def: "Défaut", values: "Valeurs", orNull: "ou null", perOs: "ou un par système", missing: "Objet inconnu" }
  : { required: "required", optional: "optional", def: "Default", values: "Values", orNull: "or null", perOs: "or one per system", missing: "Unknown object" });

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** The name of an object of the core of a chart, as a reader says it: `core-agent` is an agent. */
const typeName = (t: string) => t.replace(/\bcore-/g, "");
/** Inline code in a description: `x` → <code>x</code> (nothing else is Markdown). */
const md = (s: string) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");
const when = (s: string) => md(fr.value ? s.replace(/^when /, "si ").replace(/ is /, " vaut ").replace(/ or /g, " ou ") : s);
const refHref = (ref: string) => {
  const page = PAGE[ref] ?? "quests";
  return hrefOn(spaceOfBase(site.value.base), WORLD_STANDARD_PAGES.includes(page) ? "world" : "docs", `${fr.value ? "/fr" : ""}/reference/standards/${page}#${ref.toLowerCase()}`);
};
const show = (v: unknown) => (typeof v === "string" ? v : JSON.stringify(v));
</script>

<template>
  <div v-if="obj" class="alta-fields" :data-object="obj.object">
    <dl>
      <template v-for="f in obj.fields" :key="f.anchor">
        <div class="alta-field" :class="{ 'is-child': f.depth > 0 }" :id="f.anchor" :style="{ '--depth': f.depth }">
          <dt>
            <a class="alta-field-name" :href="`#${f.anchor}`"><code>{{ f.name }}</code></a>
            <span class="alta-field-type">
              <a v-if="f.ref" :href="refHref(f.ref)">{{ typeName(f.type) }}</a><template v-else>{{ typeName(f.type) }}</template>
              <template v-if="f.perOs">, {{ L.perOs }}</template><template v-if="f.nullable">, {{ L.orNull }}</template>
            </span>
            <span class="alta-field-req" :class="{ 'is-required': f.required }">{{ f.required ? L.required : L.optional }}</span>
          </dt>
          <dd>
            <p v-if="f.when" class="alta-field-when" v-html="when(f.when)" />
            <p v-html="md(f.description)" />
            <p v-if="f.values?.length" class="alta-field-values">
              <span class="alta-field-label">{{ L.values }}</span>
              <span v-for="v in f.values" :key="String(v)" class="alta-field-value"><code>{{ show(v) }}</code></span>
            </p>
            <p v-if="f.bounds" class="alta-field-bounds" v-html="md(f.bounds)" />
            <p v-if="f.default !== undefined" class="alta-field-default"><span class="alta-field-label">{{ L.def }}</span> <code>{{ show(f.default) }}</code></p>
          </dd>
        </div>
      </template>
    </dl>
  </div>
  <p v-else class="alta-fields-missing">{{ L.missing }}: {{ schema }} / {{ object }}</p>
</template>
