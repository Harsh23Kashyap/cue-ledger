from pathlib import Path
import json,hashlib
records=json.loads(Path('results/records.json').read_text())
assert len(records)==64
for run in records:
 assert len(run['decisions'])==80
 for step,base,guard in zip(run['decisions'],run['steps']['baseline'],run['steps']['guard'],strict=True):
  assert step['step_id']==base['step_id']==guard['step_id']
  assert set(step['selected'])==set(base['chosen'])
  assert set(step['kept'])==set(guard['chosen'])
  assert not set(step['kept'])&set(step['removed'])
  assert set(step['selected'])==set(step['kept'])|set(step['removed'])
  for task in step['selected']:
   ch=step['required_channels'][task]
   # The released artifact has every channel hidden. No visible-channel exception.
   allowed=ch is None or step['queries'].get(ch,0)>0
   assert (task in step['kept'])==allowed
 for arm in ['baseline','guard']:
  rows=run['steps'][arm];summary=run['arms'][arm]
  for metric,field in [('set_tp','tp'),('set_fp','fp'),('set_fn','fn')]:
   assert sum(len(r[field]) for r in rows)==summary[metric]
  for r in rows:
   assert set(r['tp'])==set(r['chosen'])&set(r['due'])
   assert set(r['fp'])==set(r['chosen'])-set(r['due'])
   assert set(r['fn'])==set(r['due'])-set(r['chosen'])
 assert run['arms']['baseline']['state_query_calls']==run['arms']['guard']['state_query_calls']
for name in ['FREEZE.json','FIRST_RESULTS.json']:
 if not Path(name).exists():continue
 d=json.loads(Path(name).read_text());d=d.get('files',d)
 for p,h in d.items():assert hashlib.sha256(Path(p).read_bytes()).hexdigest()==h,p
print('64 runs / 5120 paired decisions and all saved set metrics checked.')
