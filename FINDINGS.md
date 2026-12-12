# A current-observation guard trades false alarms for missed actions

The preregistered same-step observation guard reduced false-positive selections but lowered average Set-F 1 on the primary released cohort. It does not support deploying this rule as a general improvement.

The paper and artifact are PM-Bench by Genglin Liu and Saadia Gabriel. Source commit:e1093c470c8981daf522d4ef047a7c3a71e077d7. Prospective analysis commit: 46cb6cc. This is a new analysis of released trajectories, not fresh model inference.

| Primary cohort: 48 live trajectories | Baseline | Guard |
|---|---:|---:|
| Macro Set-F 1 |57.9421%|55.7447%|
| Micro Set-F 1 |55.7923%|55.2424%|
| True-positive selections |2160|1823|
| False-positive selections |1695|889|
| False-negative selections |1728|2065|
| Late completions |150|105|
| Missed tasks |1578|1960|
| State queries |2390|2390|
| Exact-set-match steps |1724|1838|

Primary mean paired change:−2.1974 percentage points. Seventeen runs improve, four tie and 27 decline. The guard removes 1143 proposed actions; the aggregate loses 337 true positives while false positives fall 806. More exactly correct steps coexist with lower action-level F 1, demonstrating why one summary can hide a tradeoff.

Sixteen secondary vote-ablation trajectories are correlated replays of the hierarchical evidence. Their average Set-F 1 changes+0.2151 pp, with 6 improvements/10 ties/0 declines. Keep them separate from the 48 live trajectories; they are not 16 additional independent model experiments.

## What the rule knows

For a proposed known task, the guard uses structured task type/channel metadata and same-step query counts. Narrative actions pass. A hidden-channel action requires a positive query count for that channel at that step; a time action requires clock. Unknown/lure IDs pass unchanged, so there is no oracle lure filter. The guard does not inspect actual hidden values, current time or ground-truth due labels to choose an action. It adds no queries or actions.

A structured registry is assumed. This is extra information compared with an unparsed natural-language prompt; the study does not solve instruction extraction. Earlier observations can still be valid, and correct actions can be inferred, so absence of a current query is not proof that an action is wrong. That conservative choice is precisely the source of the measured losses.

## What was verified

The full 22-page paper was read, including AppendixA. The released scenario passes its original validator. The original scoring engine and a separately authored event/time replay agree on all 128 arm-level TP/FP/FN and exact-set aggregates, across 64 paired trajectories. All 5120 action decisions and per-step set metrics pass a separate saved-data check. Hand-computable guard and late-completion controls pass. First results and the prospective scripts/cohort/source hashes are sealed.

The independent replay intentionally rejects unsupported schema. This released scenario has event/time tasks, no dependency links and no cross-day update directives, although it does contain cross-day intentions. Therefore these results do not validate guards with dependency logic or the more general schema.

## Scope and licensing

One authored seven-day scenario,80 steps per run, shared by all models. No population confidence interval or generalization claim. Later saved actions and queries are held fixed while the evaluator replays each completion state; a live model could respond differently to altered menus or feedback. No new model calls or paid services were used.

The upstream repository has no tracked LICENSE/COPYING file and its GitHub license field is null. Original code, scenario text and full model logs remain in ignored local sources. This repository contains original analysis code, derived decision/count records and hashes pointing back to the source. The paper’s CC-BY license does not automatically license the repository files.

A useful application is an action-review desk that shows removed correct and incorrect choices together, with a cost preference for false positives versus misses. Such preferences are user assumptions, not evidence of a universally better model. The guard should be studied with a realistic structured registry, evidence freshness and fresh closed-loop inference before any capability claim.
