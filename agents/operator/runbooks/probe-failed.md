# Runbook: a pulse probe failed
Anomaly: `probe_failed <reason>`, from `idle-unreadable(<reason>)` (`alta-protocol idle`) or
`automations-unreadable(<reason>)` (`openclaw automations list`). The pulse already gave each probe its own timeout and
retried the automations probe once, so this is a failed read, not a proven outage. Nothing to repair here.
1. `operator-act status --json` → is the anomaly still in `pulse.anomalies`, and is it in `pulse.new_anomalies`?
2. Gone: comment on the open incident card if there is one ("probe recovered at pulse <ts>"), and stop.
3. Still listed and in `new_anomalies` (only the pulse that woke me has it): one incident card for me (P2, labels
   `module:lifecycle`, `src:operator`, `due:<now + 70 min>` so the dispatcher hands it back after the next hourly
   pulse), noting the anomaly and the pulse time. Stop.
4. When that card comes back: `operator-act status --json` again. Gone → comment, stop. Still listed and no longer in
   `new_anomalies` (it lasted 2 pulses) → incident card for main (P1, labels `module:lifecycle`, `src:operator`) with
   the anomaly, both pulse times and the reason class; comment my card with its id.
Never: restart the Gateway, kickstart a LaunchAgent or re-run the probe in a loop for this anomaly; a slow probe is
main's or the Architect's to fix (the timeouts are `pulse.probe_timeout_s` in the lifecycle config).
