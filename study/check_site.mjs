import fs from "node:fs";
import crypto from "node:crypto";
import assert from "node:assert/strict";
import {
  f1,
  compareCost,
  decisionView,
  exportReview,
} from "../website/engine.mjs";
const index = JSON.parse(fs.readFileSync("website/data/index.json")),
  records = JSON.parse(fs.readFileSync("results/records.json"));
let decisions = 0;
for (const meta of index.runs) {
  const bytes = fs.readFileSync("website/data/" + meta.file);
  assert.equal(
    crypto.createHash("sha256").update(bytes).digest("hex"),
    meta.sha256,
  );
  const run = JSON.parse(bytes);
  assert.deepEqual(
    run,
    records.find((r) => r.run_id === meta.run_id),
  );
  assert.deepEqual(meta.arms, run.arms);
  for (let i = 0; i < 80; i++) {
    const view = decisionView(run, i);
    assert.equal(view.length, run.decisions[i].selected.length);
    for (const v of view) {
      assert.equal(v.kept, run.decisions[i].kept.includes(v.id));
      assert.equal(v.originalCorrect, run.steps.baseline[i].tp.includes(v.id));
      assert.equal(v.guardCorrect, run.steps.guard[i].tp.includes(v.id));
    }
    decisions++;
  }
  const c = compareCost([run], 1, 2);
  assert.equal(
    c.delta,
    run.arms.guard.set_fp +
      2 * run.arms.guard.set_fn -
      run.arms.baseline.set_fp -
      2 * run.arms.baseline.set_fn,
  );
  assert.deepEqual(
    exportReview(run, 0, "test", "run", 1, 2, [run]).derived_run,
    run,
  );
}
assert.equal(
  compareCost(
    index.runs.filter((r) => r.stratum === "primary_live"),
    1,
    1,
  ).delta,
  -469,
);
assert.equal(
  compareCost(
    index.runs.filter((r) => r.stratum === "secondary_replay"),
    1,
    1,
  ).delta,
  -13,
);
for (const n of [-1, NaN, Infinity, 1000001])
  assert.throws(() => compareCost(index.runs, n, 1));
assert.equal(f1({ set_tp: 0, set_fp: 0, set_fn: 0 }), 0);
console.log(
  `64 public bundles and ${decisions} step projections, exports and weighted costs checked.`,
);
