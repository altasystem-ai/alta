# Studio

The team chart of the standard (docs/standards/alta-chart-extensions-0.2.md §21): a writer and an editor who work on your drafts.

The chart also ships a flow, `flows/review-draft/`: it starts when a draft is ready (the chart's event
`chart.studio.draft.ready`), the editor writes notes, a person approves them, and the last step says
`chart.studio.review.done`. A program of the owner says that a draft is ready, such as
`alta-event emit chart.studio.draft.ready draft=<name>`. The part `review-flow` (`flow.add`) adds it at install; its card lists the flow's files.
