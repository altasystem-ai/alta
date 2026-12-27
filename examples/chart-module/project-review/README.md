# project-review (example)

A project chart with an automation (RFC 0047, alta-chart §3b, §9): `space.scope` is `project`, so it is installed once
per project of a space (`alta install project-review --space <id> --project <id>`). It creates no agent: its automation
names a role of the space, `role:lead`, that `space.requires` lists.

Its one part, `automation.enable`, makes the automation in the agents' runtime, on, with the project's folder and
context before the message. Removing the chart from the project removes the automation.

Check it with `alta lint examples/chart-module/project-review`.
