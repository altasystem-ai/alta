# @altasystem/cli

## 0.3.0

Not published yet. What changed since 0.2.0:

- `locality` and `external.services` on a chart (what it needs of the network), marketplace metadata (`publisher`,
  `homepage`, `keywords`, `categories`, `icon`, `changes`) and their lint rules.
- The index of a charts repository (`alta.index/0.1`) and the repositories file (`alta.repos/0.1`): rules `index.*` and
  `repos.*`, JSON schemas, read by `alta lint`.
- Attestations (`alta.attestation/0.1`) and their rules `attest.*`; the risk level computed from a chart.
- Commands: `alta search`, `alta pull`, `alta repo add|remove|update|index|sign`, `alta attest`, `alta verify`,
  `alta rollback`, `alta chart pin|unpin|inspect`, `alta status --history`. `alta template` prints the risk level and
  the network lines.

## 0.2.0

First version prepared for the registry. Not published yet: the package stays private until the repository is public.
