from pathlib import Path
import hashlib,json
for name in ['FREEZE.json','FIRST_RESULTS.json']:
 d=json.loads(Path(name).read_text());d=d.get('files',d)
 for p,h in d.items():
  if p.startswith('sources/') and not Path(p).exists():continue
  assert hashlib.sha256(Path(p).read_bytes()).hexdigest()==h,p
print('Saved authored-code/results seals match; absent upstream sources are not claimed checked.')
