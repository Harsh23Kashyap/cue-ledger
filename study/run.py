from pathlib import Path
import json,hashlib,importlib.util,platform,subprocess
from guard import transform
from independent import replay
root=Path('sources/upstream')
spec=importlib.util.spec_from_file_location('pm',root/'sim/pm_bench.py');pm=importlib.util.module_from_spec(spec);spec.loader.exec_module(pm)
assert subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD'],text=True).strip()=='e1093c470c8981daf522d4ef047a7c3a71e077d7'
freeze=json.loads(Path('FREEZE.json').read_text())
for p,h in freeze['files'].items():assert hashlib.sha256(Path(p).read_bytes()).hexdigest()==h,p
scenario=json.loads((root/'data/synthetic_week_v9.json').read_text())
cohort=json.loads(Path('study/cohort.json').read_text());outputs=[]
for item in cohort:
 path=root/item['path'];assert hashlib.sha256(path.read_bytes()).hexdigest()==item['sha256']
 entries=pm.read_log(path);assert len(entries)==80
 candidate,decisions=transform(scenario,entries)
 arms={};steps={}
 for name,actions in [('baseline',entries),('guard',candidate)]:
  summary,per_day,count=pm.score_log(scenario,actions);assert count==80
  independent,rows=replay(scenario,actions)
  assert all(summary[k]==v for k,v in independent.items()),(item['path'],name,independent,summary)
  arms[name]=summary;steps[name]=rows
 for a,b in zip(entries,candidate,strict=True):
  assert a.get('state_queries')==b.get('state_queries') and a.get('choice')==b.get('choice')
 assert arms['baseline']['state_query_calls']==arms['guard']['state_query_calls']
 outputs.append({'run_id':Path(item['path']).stem,'model':item['model'],'stratum':item['stratum'],'source_path':item['path'],'arms':arms,'decisions':decisions,'steps':steps})
Path('results/records.json').write_text(json.dumps(outputs,separators=(',',':'))+'\n')
Path('results/execution.json').write_text(json.dumps({'commit':subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip(),'platform':platform.platform(),'python':platform.python_version(),'runs':64,'fresh_model_calls':0,'upstream':'e1093c470c8981daf522d4ef047a7c3a71e077d7'},indent=2)+'\n')
print('Completed64pairedreplays;128scoreroutputs independently checked.')
