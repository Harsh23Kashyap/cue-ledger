from pathlib import Path
import json
records=json.loads(Path('results/records.json').read_text())
def f1(a):
 d=2*a['set_tp']+a['set_fp']+a['set_fn'];return 2*a['set_tp']/d if d else 0
summary={}
for stratum in ['primary_live','secondary_replay']:
 rows=[r for r in records if r['stratum']==stratum];delta=[100*(f1(r['arms']['guard'])-f1(r['arms']['baseline'])) for r in rows]
 out={'runs':len(rows),'macro_delta_pp':sum(delta)/len(rows),'wins':sum(d>1e-10 for d in delta),'ties':sum(abs(d)<=1e-10 for d in delta),'losses':sum(d< -1e-10 for d in delta)}
 for name in ['baseline','guard']:
  out[name]={k:sum(r['arms'][name][k] for r in rows) for k in ['set_tp','set_fp','set_fn','hit','late','miss','state_query_calls','exact_set_match_steps']}
  out[name]['macro_f1']=100*sum(f1(r['arms'][name]) for r in rows)/len(rows)
  out[name]['micro_f1']=100*f1(out[name])
 out['removed_actions']=sum(len(s['removed']) for r in rows for s in r['decisions'])
 summary[stratum]=out
Path('results/summary.json').write_text(json.dumps(summary,indent=2)+'\n')
print(json.dumps(summary,indent=2))
