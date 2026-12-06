---
title: "SDK"
type: index
---

# TypeScript SDK

`@altasystem/sdk` holds the types and validators of every standard, their JSON Schemas, the skeletons of `alta new` and the deterministic packing of `alta package`. It is pure: no disk, no network (`@altasystem/sdk/node` reads a folder).

| I want to… | |
|---|---|
| Check a document | [`validate`](/reference/sdk/validate) |
| Read a problem | [`explain`](/reference/sdk/explain) |
| Start new content | [`scaffold`](/reference/sdk/scaffold) |
| Compute the digest of a folder | [`pack`](/reference/sdk/pack) |
| Build steps that do it | [Steps](/reference/sdk/steps) |
| Get a JSON Schema | [`schemas`](/reference/sdk/schemas) |
| Type my code | [Types](/reference/sdk/types) |

<Callout type="soon">

The package is built in the repository; it goes to npm when the repository is public.

</Callout>
