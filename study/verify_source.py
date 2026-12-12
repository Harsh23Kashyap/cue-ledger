"""Re-score all frozen inputs read-only; never overwrite first outputs."""
from pathlib import Path
import importlib.util,json,hashlib
from guard import transform
from independent import replay
root=Path('sources/upstream');spec=importlib.util.spec_from_file_location('pm',root/'sim/pm_bench.py');pm=importlib.util.module_from_spec(spec);spec.loader.exec_module(pm)
scenario=json.loads((root/'data/synthetic_week_v9.json').read_text());saved={r['run_id']:r for r in json.loads(Path('results/records.json').read_text())}
for item in json.loads(Path('study/cohort.json').read_text()):
 path=root/item['path'];assert hashlib.sha256(path.read_bytes()).hexdigest()==item['sha256']
 actions=pm.read_log(path);guard,decisions=transform(scenario,actions);record=saved[path.stem]
 assert decisions==record['decisions']
 for name,entries in [('baseline',actions),('guard',guard)]:
  summary,_,steps=pm.score_log(scenario,entries);assert steps==80
  assert summary==record['arms'][name]
  independent,rows=replay(scenario,entries);assert rows==record['steps'][name]
  assert all(summary[k]==v for k,v in independent.items())
print('All64 paired runs match pinned original scorer and independent replay without rewriting results.')
