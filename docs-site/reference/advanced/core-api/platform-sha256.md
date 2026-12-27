---
title: "core/platform/sha256.ts"
type: "reference"
outline: [2,3]
---

# `core/platform/sha256.ts`

<p class="generated-note">Generated from the exports of <a href="https://github.com/altasystem-ai/alta/blob/main/core/platform/sha256.ts"><code>core/platform/sha256.ts</code></a> · <code>npm run docs:gen</code></p>

sha256 (FIPS 180-4), synchronous and pure: the digest of a pack (packages/sdk/src/pack.ts), the runtime name of an instance's Alta server (core/spaces/spaces.ts) and the seal of what the owner confirmed (core/knowledge/seal.ts). No library, no disk: it runs in a page as in node.

**Standards that cite this file**: No standard page cites this file yet.

## Exports

### `sha256Bytes` <Badge type="info" text="function" />

The sha256 of bytes: its 32 bytes.

```ts
function sha256Bytes(data: Uint8Array): Uint8Array
```

### `sha256` <Badge type="info" text="const" />

The sha256 of bytes (or of a string, as UTF-8), in lower-case hex.

```ts
const sha256 = (input: Uint8Array | string): string => …
```
