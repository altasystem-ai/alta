# RFC 0037: Bundles: a whole service in one install (`kind: "bundle"`)

| | |
|---|---|
| State | accepted |
| Format | `alta.chart/0.1` (the kind `bundle`, the rules `chart.bundle` and `chart.bundle-roles`, the plan's `member-<id>` steps and selector `member:<id>`), `alta.system/1` (a release's `members`) |
| Issue | none (from the owner's request: install the agents of a whole service at once) |
| Authors | the maintainers |

## Problem

The community registry holds one chart per role: a prospector, an account executive, a sales engineer, revenue
operations. A person who wants a sales team installs them one by one, in the right order (the lead first), and agrees
to each.

`requires.charts` only **requires**: the plan of a chart gives each missing chart a blocking step "Install X first".
No kind fits a chart whose only content is a list of other charts: a `team` would copy the agents (their roles would
collide with the charts of one agent, `RoleTaken`, and their texts would drift); a `module` must have parts; a
`content` chart is data for an app.

## Proposal

### 1. The kind `bundle`

```json
{
  "id": "sales-team-pack", "kind": "bundle", "version": "0.1.0", "parts": [], "capabilities": [],
  "requires": { "charts": [
    { "id": "sales-lead", "version": "^0.1.0" },
    { "id": "sales-prospector", "version": "^0.1.0" },
    { "id": "revenue-operations", "version": "^0.1.0", "optional": true }
  ] }
}
```

- Its members are the entries of `requires.charts`: 2 to 12, each once, at least one not optional. Resolution follows
  alta-chart §7 (one version per space, the highest that satisfies the range).
- It has nothing of its own: no parts, agents, needs, values, sign-ins, services, MCP servers, flows, hooks, repairs,
  extensions, locality, external services or privacy, and asks for no capability (`chart.bundle`).
- Its ready proofs are generated: one `chart { id, version }` per member that is not optional. Nothing an author
  could not write.
- A member is of kind `agent`, `team`, `module`, `skill` or `content`. Its scope is `space` by default; a bundle of
  the machine scope holds no member of space scope.
- Two members giving the same role in the space are refused (`chart.bundle-roles`). A member that requires a role a
  member listed after it gives is a warning.

### 2. The install

1. **One consent**, the sum of the consents of the members to install: what each asks for, the highest risk and
   every reason once, each need line, what leaves the machine, what repairs itself. A member already installed at a
   version in its range is said to be here.
2. **Agreeing** writes the bundle's release, then the release of each member to install, as if each one's own
   consent were given. Each member then goes on with its own plan, driven like an install the owner agreed to; what
   needs an answer (a value, a provider, a sign-in) waits for the owner in that member's page. The bundle's plan shows
   one step `member-<id>` per member, proven by its release, then its ready proofs.
3. **Partial failure**: a member that cannot be recorded (its role taken, this machine refuses it) is said with its
   reason; the others go on, and the bundle is not ready until it is there.
4. **Optional members** are ticked by default; `without` (a list of optional member ids) on `POST /api/charts/consent`
   and `POST /api/charts/install` leaves them out.
5. **Updates**: the members follow their own versions; the bundle fixes ranges. Adding a member or widening a range is
   a widening.
6. **Removal**: removing a bundle removes its release only; its members stay, each removed on its own.

### 3. What the machine and the store say

- `alta.system/1`: a bundle's release has `members`, one entry per chart it lists, `{ chart, optional?, installed,
  version?, sync?, health? }`, read from the other releases: a page shows a pack's state without computing it.
- The catalog row of a bundle has `pack`, the number of charts it brings; its card says "Pack · 4 charts in one
  install", its preview lists the members under "In this pack", the optional ones marked.
- `GET`/`POST /api/charts/template` of a bundle answers `members`: each member's title, kind, roles, whether it is
  optional, and its state here (`here`, `install`, or `blocked` with its reason).

## Alternatives

- A `team` that copies the agents: role and object collisions with the charts of one agent, texts that drift.
- A `module` with a dummy part: code for one case, and it still installs nothing.
- A page of the registry that lists commands: no single consent, no state on the machine.
- Chaining every member's steps into the bundle's own plan (ids prefixed `<member>:`): one long page, but every
  renderer and the run engine would have to know steps of another chart. Each member keeps its own plan instead.

## Open questions

- Should a bundle set values of its members (one tone for a whole team)? Not in this version: it would widen what a
  bundle may do.
- Should removing a bundle offer to remove the members no other instance requires? Not in this version.
