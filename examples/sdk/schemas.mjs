// The JSON Schema of a document, and its problems against it (what an editor underlines).
import { chartScaffold, schemaFields, schemaFor, validateSchema } from "@altasystem/sdk";

const schema = schemaFor("alta.chart/0.1");
console.log(schema.$id);
console.log(schemaFields(schema).length > 50);

const chart = JSON.parse(chartScaffold("my-agent", "agent").find(f => f.path === "chart.json").content);
console.log(validateSchema(schema, { ...chart, parts: "none" }));
