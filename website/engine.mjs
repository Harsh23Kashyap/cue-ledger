export function f1(a) {
  const denominator = 2 * a.set_tp + a.set_fp + a.set_fn;
  return denominator ? (200 * a.set_tp) / denominator : 0;
}
export function compareCost(runs, fpWeight, fnWeight) {
  if ([fpWeight, fnWeight].some((v) => !Number.isFinite(v) || v < 0 || v > 1e6))
    throw new Error("Use finite weights from 0 to 1,000,000.");
  const scores = { baseline: 0, guard: 0 };
  for (const r of runs)
    for (const arm of Object.keys(scores))
      scores[arm] +=
        r.arms[arm].set_fp * fpWeight + r.arms[arm].set_fn * fnWeight;
  return { ...scores, delta: scores.guard - scores.baseline };
}
export function decisionView(run, step) {
  const d = run.decisions[step],
    base = run.steps.baseline[step],
    guard = run.steps.guard[step];
  return d.selected.map((id) => ({
    id,
    channel: d.required_channels[id],
    queries: d.queries[d.required_channels[id]] || 0,
    kept: d.kept.includes(id),
    originalCorrect: base.tp.includes(id),
    guardCorrect: guard.tp.includes(id),
  }));
}
export function exportReview(
  run,
  step,
  note,
  scope,
  fpWeight,
  fnWeight,
  costRuns,
) {
  return {
    format: "cue-ledger-review-v1",
    source:
      "https://github.com/genglinliu/PMBench/tree/e1093c470c8981daf522d4ef047a7c3a71e077d7",
    derived_run: run,
    review: {
      step,
      note,
      scope,
      fpWeight,
      fnWeight,
      cost: compareCost(costRuns, fpWeight, fnWeight),
    },
    limitations:
      "Fixed released trajectories, one synthetic week, structured registry assumed. Not fresh inference or a real-world deployment result.",
  };
}
