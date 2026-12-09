---
title: "SDK"
type: index
---

# TypeScript SDK

`@altasystem/sdk` holds the types and validators of the Agent Charts protocol (charts, catalogs, licences, indexes, flows, steps and checks), their JSON Schemas, the skeletons of `alta chart new` and the deterministic packing of `alta package`. It is pure: no disk, no network (`@altasystem/sdk/node` reads a folder).

An app adds its own formats through its own entry: the World app's are in [`@altasystem/sdk/world`](/world/reference/sdk/). Importing it registers them, and `validate` then reads them too.

| I want to… | |
|---|---|
| Check a document | [`validate`](/reference/sdk/validate) |
| Read a problem | [`explain`](/reference/sdk/explain) |
| Start a chart | [`scaffold`](/reference/sdk/scaffold) |
| Compute the digest of a folder | [`pack`](/reference/sdk/pack) |
| Build steps that do it | [Steps](/reference/sdk/steps) |
| Get a JSON Schema | [`schemas`](/reference/sdk/schemas) |
| Type my code | [Types](/reference/sdk/types) |

<Callout type="soon">

The package is built in the repository; it goes to npm when the repository is public.

</Callout>
