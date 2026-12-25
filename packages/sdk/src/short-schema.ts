// The JSON Schema of alta.chart/0.2 (an Agent Chart's chart.json): the core page, then the extensions this engine reads,
// whose fields are described in chart-schema.ts. It checks the shape; the rules are core/charts/short.ts and chart.ts.
import { CHART_DEFS, CHART_ROOT } from "./chart-schema";
import type { Schema } from "./schemas";

const FIELDS = CHART_ROOT.properties as Record<string, Schema>;
const pick = (names: string): Record<string, Schema> => Object.fromEntries(names.split(" ").map(n => [n, FIELDS[n]]));
const extension = (description: string, properties: Record<string, Schema>): Schema => ({ type: "object", description, properties, additionalProperties: false });
/** By id, what is added to an entry of the core: the fields of the engine's entry (chart-schema.ts), but the ones the core says. */
const byId = (description: string, def: string, said: string, more: Record<string, Schema> = {}): Schema => {
  const whole = CHART_DEFS[def] as Schema & { anyOf?: Schema[] };
  const { required: _, description: __, ...entry } = (whole.anyOf?.at(-1) ?? whole) as Schema & { properties: Record<string, Schema> };
  return { type: "object", description, additionalProperties: { ...entry, properties: { ...Object.fromEntries(Object.entries(entry.properties).filter(([k]) => !said.split(" ").includes(k))), ...more } } };
};
const TOOLS = (CHART_DEFS.agent as any).properties.permissions.properties as { tools: { properties: { allow: Schema } }; exec: Schema };
const ref = (name: string): Schema => ({ $ref: `#/$defs/${name}` });
const PART = CHART_DEFS.part as Schema & { properties: Record<string, Schema> }, PROOFS = FIELDS.proofs as Schema;

/** What Alta OS does beyond the core (`ai.altasystem.engine`). */
const ENGINE = extension("What the engine Alta OS does beyond the core.", {
  ...pick("$comment kind origin locality support resources requires external signins groups personalize flows events knowledge services uses models hooks package space runtime main repairs review"),
  needs: byId("What the core has no word for, added to a need by its id; or a need of another kind.", "need", ""),
  agents: byId("Added to an agent of the core, by its id.", "agent", "id name summary model channel permissions plugins skills", { tools: { ...TOOLS.tools.properties.allow, description: "Tools of Alta the core has no word for." }, exec: TOOLS.exec }),
  automations: byId("Added to an automation of the core, by its id; or an automation started by a program.", "automation", ""),
  values: byId("Added to a question of the core, by its id.", "value", "", { choices: { type: "object", description: "Added to a choice, by its id.", additionalProperties: { type: "object" } }, soon: { type: "object", description: "Choices announced, not open yet: their words, by id.", additionalProperties: ref("core-text") } }),
  plugins: { type: "object", description: "Added to a plugin, by its folder.", additionalProperties: { type: "object", properties: { share: { enum: ["space"], description: "Its servers are registered once per space, their secrets asked once." } }, additionalProperties: false } },
  steps: { const: "none", description: "The engine's own installer creates what the chart names: no step is worked out, it is only read." },
  parts: { type: "array", description: "Steps of its own, before those of the core.", items: { ...PART, properties: { ...PART.properties, last: { type: "boolean", description: "It comes after the steps of the core." } } } },
  proofs: { ...PROOFS, required: undefined },
});
const OUTPUT = extension("What the chart makes, laid out by the host.", pick("output personalize"));
const STORE = extension("The page of the chart in the library.", pick("categories why previews price privacy changes connects status"));

const CORE: Schema = {
  description: "chart.json of the core format.",
  type: "object",
  additionalProperties: false,
  required: ["schema", "name", "version", "description"],
  properties: {
    "$schema": { type: "string" },
    schema: { const: "alta.chart/0.2" },
    name: { type: "string", pattern: "^[a-z](-?[a-z0-9])*$", minLength: 2, maxLength: 41, not: {const: "main"} },
    version: { type: "string", pattern: "^[0-9]+\\.[0-9]+\\.[0-9]+$" },
    description: { "$ref": "#/$defs/core-text" },
    displayName: { "$ref": "#/$defs/core-text" },
    author: {
      type: "object",
      additionalProperties: false,
      required: ["name"],
      properties: { name: {type: "string", minLength: 1}, email: {type: "string", minLength: 1}, url: {type: "string", minLength: 1} },
    },
    license: { type: "string", minLength: 1 },
    homepage: { type: "string", minLength: 1 },
    repository: { type: "string", minLength: 1 },
    keywords: { type: "array", items: {type: "string", minLength: 1} },
    agent: { "$ref": "#/$defs/core-agent" },
    agents: { type: "object", propertyNames: {"$ref": "#/$defs/core-id"}, additionalProperties: {"$ref": "#/$defs/core-agent"}, minProperties: 1 },
    plugins: { type: "object", minProperties: 1, propertyNames: {"$ref": "#/$defs/core-id"}, additionalProperties: {"$ref": "#/$defs/core-plugin"} },
    needs: {
      type: "object",
      minProperties: 1,
      propertyNames: { type: "string", pattern: "^(model|channel)(-[a-z0-9]+)*$", maxLength: 32 },
      additionalProperties: { "$ref": "#/$defs/core-need" },
    },
    questions: { type: "object", minProperties: 1, propertyNames: {"$ref": "#/$defs/core-id"}, additionalProperties: {"$ref": "#/$defs/core-question"} },
    automations: { type: "object", minProperties: 1, propertyNames: {"$ref": "#/$defs/core-id"}, additionalProperties: {"$ref": "#/$defs/core-automation"} },
    checks: { type: "object", minProperties: 1, propertyNames: {"$ref": "#/$defs/core-id"}, additionalProperties: {"$ref": "#/$defs/core-check"} },
    platforms: { type: "array", minItems: 1, uniqueItems: true, items: {enum: ["macos", "linux", "windows"]} },
    requires: { type: "array", items: {"$ref": "#/$defs/core-extension"} },
  },
  not: { required: ["agent", "agents"] },
};

export const SHORT_DEFS: Record<string, Schema> = {
  "core-id": { type: "string", pattern: "^[a-z](-?[a-z0-9])*$", maxLength: 32 },
  "core-text": {
    description: "A string, or one per language.",
    oneOf: [
      { type: "string", minLength: 1 },
      { type: "object", minProperties: 1, propertyNames: {pattern: "^[a-z]{2}(-[A-Za-z]{2,4})?$"}, additionalProperties: {type: "string", minLength: 1} },
    ],
  },
  "core-path": { type: "string", description: "A path inside the chart, with /.", pattern: "^(?!/)(?!.*(^|/)\\.\\.(/|$))[^\\\\]+$" },
  "core-extension": { type: "string", pattern: "^[a-z][a-z0-9]*(\\.[a-z][a-z0-9-]*){1,4}$" },
  "core-when": {
    type: "object",
    description: "One question, and the answer needed or a list of them.",
    minProperties: 1,
    maxProperties: 1,
    propertyNames: { "$ref": "#/$defs/core-id" },
  },
  "core-tool": {
    type: "string",
    anyOf: [
      { enum: ["fs.read", "fs.write", "fs.edit", "shell.run", "web.search", "web.fetch", "web.browse", "channel.send", "agent.send"] },
      { pattern: "^mcp\\.[a-z0-9][a-z0-9_-]*\\.(\\*|[A-Za-z0-9][A-Za-z0-9_-]*)$" },
    ],
  },
  "core-agent": {
    type: "object",
    additionalProperties: false,
    required: ["instructions"],
    properties: {
      instructions: { oneOf: [{"$ref": "#/$defs/core-path"}, {type: "array", minItems: 1, items: {"$ref": "#/$defs/core-path"}}] },
      displayName: { "$ref": "#/$defs/core-text" },
      description: { "$ref": "#/$defs/core-text" },
      plugins: { type: "array", items: {"$ref": "#/$defs/core-id"} },
      tools: { type: "array", items: {"$ref": "#/$defs/core-tool"} },
      deny: { type: "array", items: {"$ref": "#/$defs/core-tool"} },
      model: { "$ref": "#/$defs/core-id" },
      channel: { oneOf: [{"$ref": "#/$defs/core-id"}, {const: false}] },
    },
  },
  "core-plugin": {
    type: "object",
    additionalProperties: false,
    properties: {
      from: {
        type: "object",
        additionalProperties: false,
        required: ["git", "commit", "sha256"],
        properties: {
          git: { type: "string", pattern: "^https://" },
          commit: { type: "string", pattern: "^[0-9a-f]{40}$" },
          path: { "$ref": "#/$defs/core-path" },
          sha256: { type: "string", pattern: "^[0-9a-f]{64}$" },
        },
      },
      versions: { type: "object", propertyNames: {pattern: "^(npm|pypi):.+$"}, additionalProperties: {type: "string", minLength: 1} },
      asks: {
        type: "object",
        additionalProperties: {
          type: "object",
          additionalProperties: false,
          required: ["label"],
          properties: { label: {"$ref": "#/$defs/core-text"}, hint: {"$ref": "#/$defs/core-text"}, secret: {type: "boolean"}, optional: {type: "boolean"} },
        },
      },
      when: { "$ref": "#/$defs/core-when" },
    },
  },
  "core-need": {
    type: "object",
    additionalProperties: false,
    properties: {
      why: { "$ref": "#/$defs/core-text" },
      features: { type: "array", items: {enum: ["tools", "vision", "long-context", "json", "push", "reply", "files", "voice", "buttons"]} },
      strength: { enum: ["light", "mid", "strong", "strongest"] },
      optional: { type: "boolean" },
    },
  },
  "core-question": {
    type: "object",
    additionalProperties: false,
    required: ["ask", "type"],
    properties: {
      ask: { "$ref": "#/$defs/core-text" },
      type: { enum: ["text", "number", "boolean", "time", "choice"] },
      hint: { "$ref": "#/$defs/core-text" },
      choices: {
        type: "object",
        minProperties: 1,
        propertyNames: { "$ref": "#/$defs/core-id" },
        additionalProperties: {
          anyOf: [
            { "$ref": "#/$defs/core-text" },
            {
              type: "object",
              additionalProperties: false,
              required: ["label"],
              properties: { label: {"$ref": "#/$defs/core-text"}, hint: {"$ref": "#/$defs/core-text"} },
            },
          ],
        },
      },
      default: { type: ["string", "number", "boolean"] },
      optional: { type: "boolean" },
      when: { "$ref": "#/$defs/core-when" },
    },
    if: { properties: {type: {const: "choice"}} },
    then: { required: ["choices"] },
    else: { properties: {choices: false} },
  },
  "core-automation": {
    type: "object",
    additionalProperties: false,
    required: ["schedule", "prompt"],
    properties: {
      schedule: {
        oneOf: [
          {
            type: "object",
            additionalProperties: false,
            required: ["daily"],
            properties: { daily: {type: "string", pattern: "^(([01][0-9]|2[0-3]):[0-5][0-9]|\\$[a-z](-?[a-z0-9])*)$"} },
          },
          { type: "object", additionalProperties: false, required: ["every"], properties: {every: {type: "string", pattern: "^[1-9][0-9]{0,3}[mhd]$"}} },
          {
            type: "object",
            additionalProperties: false,
            required: ["cron"],
            properties: { cron: {type: "string", minLength: 1}, timezone: {type: "string", minLength: 1} },
          },
        ],
      },
      prompt: { oneOf: [{type: "string", minLength: 1}, {type: "object", additionalProperties: false, required: ["file"], properties: {file: {"$ref": "#/$defs/core-path"}}}] },
      agent: { "$ref": "#/$defs/core-id" },
      title: { "$ref": "#/$defs/core-text" },
      when: { "$ref": "#/$defs/core-when" },
    },
  },
  "core-check": {
    type: "object",
    additionalProperties: false,
    required: ["title"],
    properties: {
      title: { "$ref": "#/$defs/core-text" },
      automation: { "$ref": "#/$defs/core-id" },
      late: { type: "string", pattern: "^[1-9][0-9]{0,3}[mhd]$" },
      file: { type: "string", pattern: "^~/" },
      url: { type: "string", pattern: "^http://127\\.0\\.0\\.1:[0-9]{2,5}(/|$)" },
      run: { "$ref": "#/$defs/core-id" },
      when: { "$ref": "#/$defs/core-when" },
    },
    oneOf: [{required: ["automation", "late"]}, {required: ["file"]}, {required: ["url"]}],
    dependentRequired: { late: ["automation"] },
  },
};

export const SHORT_ROOT: Schema = {
  ...CORE,
  properties: {
    ...(CORE.properties as Record<string, Schema>),
    extensions: {
      type: "object", description: "What the core does not have, by the name of who reads it.", propertyNames: { $ref: "#/$defs/core-extension" },
      properties: { "ai.altasystem.engine": ENGINE, "ai.altasystem.output": OUTPUT, "ai.altasystem.store": STORE }, additionalProperties: { type: "object" },
    },
  },
};
