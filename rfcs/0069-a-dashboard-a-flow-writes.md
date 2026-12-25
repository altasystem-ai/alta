# RFC 0069: A dashboard a flow writes

| | |
|---|---|
| State | accepted |
| Format | one more place of `alta.dashboard/0.1` (a chart instance's own folder), one more form of a dashboard's id (`c~<chart>~<name>`) |
| Issue | none |
| Authors | the maintainers |

## Problem

A dashboard ([RFC 0043](0043-dashboards.md)) is two files in the folder `dashboards` of an agent's working folder or of
a project's folder. A flow whose scripts compute everything a page shows (a graph of what a memory holds, the state of
an import) has no place to write one: a script step does not know where the runtime keeps an agent's working folder,
and passing a page of several hundred kilobytes through a model so that the agent writes it is slow, costly and
changes it.

## Proposal

A third place: the folder `dashboards` of **a chart instance's own folder**,
`~/.local/share/alta/spaces/<space>/charts/<chart>/`, where the script steps of the chart's flows already keep what
outlives a run. The two files, their limits, the manifest and the policy the page is served under are the same.

- Its id is `c~<chart>~<name>`.
- It is listed when the chart has an agent in the space. The folder of a chart that is not in the space is not read.
- `agent` in its manifest is shown when it names an agent of that chart in the space.

## What does not change

The manifest and its rules, the sizes, the list's route, the page's route and its key, the policy and the sandbox. A
page still gets nothing of the machine: a script inlines what it shows.

## Compatibility

Additive. A reader of before lists the dashboards of agents and projects, and answers 404 to an id `c~…`.

## Security and privacy

The page is served as every dashboard: an origin of its own, no request, no token. A row never says a folder's path.
The place is a folder only the owner's programs write to; a link in place of the folder or of a file is not followed.

## Implementation and examples

`core/dashboards/dashboard.ts` (`DashboardPlace`, `dashboardId`, `placeOf`), `server/dashboards/store.mjs`
(`instanceOf`), `server/dashboards/index.mjs`. Tests: `tests/dashboards.test.ts`. Page:
[alta-dashboard-0.1](../docs/standards/alta-dashboard-0.1.md) §1 and §3.
