# Reporter

An Agent Chart (alta.chart/0.2) whose agent keeps a dashboard (alta.dashboard/0.1) in its working folder. Check it
with `alta lint ./reporter`, then install it on this machine with `alta install ./reporter` (it shows the plan;
`--yes` runs it). The two files the agent writes look like `../orders-week.html` and `../orders-week.json`.
