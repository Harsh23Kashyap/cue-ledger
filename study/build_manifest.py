from pathlib import Path
import hashlib,json
root=Path('sources/upstream')
logs=sorted(p for p in (root/'runs/all_results_v9').rglob('*.jsonl') if not p.name.endswith('.ledger.jsonl'))
assert len(logs)==64,len(logs)
manifest=[]
for p in logs:
 relative=str(p.relative_to(root));kind='secondary_replay' if p.name.startswith(('hier-majority-vote','hier-unanimous-vote')) else 'primary_live'
 manifest.append({'path':relative,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'stratum':kind,'model':p.relative_to(root/'runs/all_results_v9').parts[0]})
assert sum(r['stratum']=='primary_live' for r in manifest)==48
Path('study/cohort.json').write_text(json.dumps(manifest,indent=2)+'\n')
