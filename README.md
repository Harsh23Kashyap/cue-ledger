# Cue Ledger

[Study website](https://harsh23kashyap.github.io/cue-ledger/)

An original replay analysis and interactive review tool for PM-Bench by Genglin Liu and Saadia Gabriel. A fixed current-observation guard lowers false positives but also blocks useful intentions. On the 48 primary live trajectories, average Set-F1 falls by 2.1974 percentage points. The 16 correlated vote replays are analysed separately.

The application lets a researcher follow the seven-day timeline, inspect what information was available to the guard, compare both scored action sets, assign explicit error costs and export a review. It replays derived records, not live model inference. No original scenario prose or complete model transcript is distributed here.

## Evidence

- `study/PROTOCOL.md`: prospective plan committed at 46cb6cc before cohort scoring.
- `study/cohort.json`: all 64 original trajectory paths and SHA-256 hashes.
- `FREEZE.json`: input, evaluator and analysis-code freeze.
- `FIRST_RESULTS.json`: first result seals.
- `results/records.json`: numerical/action-set derivatives,128 arm-level score records and 5,120 paired step decisions.
- `FINDINGS.md`: primary losses, secondary results, assumptions and limitations.
- `results/fresh-replay.json`: exact fresh-process reproduction.

## Reproduce

Python 3 and Node 22+ are sufficient; no model credentials are needed. Obtain the original artifact into `sources/upstream` and check out commit e1093c470c8981daf522d4ef047a7c3a71e077d7. The upstream repository has no explicit license, so its code and full data are not vendored here.

```sh
git clone https://github.com/genglinliu/PMBench.git sources/upstream
git -C sources/upstream checkout e1093c470c8981daf522d4ef047a7c3a71e077d7
python3 study/controls.py
python3 study/check_saved.py
node study/check_site.mjs
python3 -m http.server 4452 --directory website --bind 127.0.0.1
```

`study/run.py` imports the pinned upstream scorer and independently reconstructs its set metrics. It writes result files, so run it in an isolated copy and compare with the sealed first results rather than overwriting them. The scorer uses no API credentials. The independent implementation rejects schema beyond the released event/time scenario instead of silently approximating it.

The guard assumes a structured registry, does not parse natural-language instructions, adds no queries/actions and holds later model proposals fixed. Earlier observations can remain valid. The result does not establish closed-loop behavior, real-world readiness or general model improvement.
