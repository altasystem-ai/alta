# Runbook: Gateway unhealthy or tailnet unreachable
Anomaly: `gateway_unhealthy` or `tailnet_down`.
1. `operator-act probe gateway` / `operator-act probe tailnet` → state and since when.
   `SKIP tailnet cli-not-found`: no Tailscale CLI on this machine (neither on the PATH nor in the Tailscale app), so the
   tailnet state is unknown, not down. Do not treat it as an outage: card comment "tailnet probe unavailable", and an
   incident card for main (P2) only if none is open for it (the pulse shows it as warning `tailnet-probe-unavailable`).
2. Tailnet down and the machine has no internet: nothing to repair; card comment, stop (the morning retry covers briefs).
3. Gateway degraded but answering (I am running, so it answers): incident card for main (P0) with the probe output.
   I do not restart the Gateway: it hosts my own session and a restart is an owner or main action.
4. Tell the owner if it lasts more than two pulses.
