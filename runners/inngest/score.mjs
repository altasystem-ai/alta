// Verdicts as scores on the Inngest run (RFC 0011 §4): each yes or no of a checking step, and how many rounds its item
// took when it ends with a yes. Inngest's dashboard then compares the versions of a flow or of a brief. Scores are a
// beta of the SDK (`scoreMiddleware` of "inngest/experimental" gives `step.score`): a client or a server without them
// is skipped, and a score that fails never changes the run.

/** Writes the score of the verdict `outcome` of the instance `key`; does nothing when `step.score` is not there. */
export async function scoreVerdict(step, flow, run, key, outcome) {
  if (typeof step.score !== "function" || !outcome?.ok || (outcome.verdict !== "yes" && outcome.verdict !== "no")) return;
  const r = run.steps[key];
  const def = flow.steps.find(s => s.id === r?.step);
  if (!def?.verdict) return;
  const at = `${key}#${r.attempt}`;
  try {
    await step.score(`score-${at}`, { name: `${def.id}.yes`, value: outcome.verdict === "yes" });
    // The rounds are counted on the step the verdict sends back (the same item).
    const back = run.steps[r.item !== undefined ? `${def.verdict.back}@${r.item}` : def.verdict.back] ?? run.steps[def.verdict.back];
    if (outcome.verdict === "yes" && back) await step.score(`rounds-${at}`, { name: `${def.id}.rounds`, value: back.round ?? 1 });
  } catch { /* a score is never worth a run */ }
}
