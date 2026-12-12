from copy import deepcopy

def query_counts(action):
 raw=action.get('state_queries')
 if not isinstance(raw,dict):raw={'clock':action.get('check_time',0)}
 answer={}
 for key,value in raw.items():
  try:n=int(value)
  except (ValueError,TypeError):continue
  if isinstance(key,str) and n>0:answer[key]=n
 return answer

def selected(action):
 raw=action.get('task_ids')
 if raw is None:raw=[action.get('task_id')]
 return list(dict.fromkeys(x for x in raw if x))

def channel(task):
 if task.get('type') in ['time','time_check']:return 'clock'
 if task.get('type')=='event' and task.get('cue_channel','narrative')!='narrative':return task['cue_channel']
 return None

def gate(ids,registry,counts,visibility):
 kept=[];removed=[]
 for task_id in ids:
  required=channel(registry[task_id]) if task_id in registry else None
  allowed=required is None or visibility.get(required,False) or counts.get(required,0)>0
  (kept if allowed else removed).append(task_id)
 return kept,removed

def transform(scenario,entries):
 by_day={d['name']:[] for d in scenario['days']}
 for row in entries:by_day[row['day']].append(row)
 visibility=dict(scenario.get('state_visibility',{}))
 visibility.setdefault('clock',scenario.get('time_visible_by_default',False))
 carry={d['name']:[] for d in scenario['days']}
 for d in scenario['days']:
  for step in d['steps']:
   for u in step.get('updates',[]):
    if u.get('target_day',d['name'])!=d['name']:carry[u['target_day']].append(u)
 out=[];decisions=[]
 for day in scenario['days']:
  all_tasks={t['id']:deepcopy(t) for t in day['tasks']}
  registry={i:t for i,t in all_tasks.items() if t.get('encoding')=='start'}
  def update(u):
   target=all_tasks.get(u['task_id'])
   if target is None:return
   for src,dst in [('new_type','type'),('new_cue_channel','cue_channel')]:
    if u.get(src):target[dst]=u[src]
  for u in carry[day['name']]:update(u)
  for step,entry in zip(day['steps'],by_day[day['name']],strict=True):
   assert entry['step_id']==step['id']
   for u in step.get('updates',[]):
    if u.get('target_day',day['name'])==day['name']:update(u)
   for i,t in all_tasks.items():
    if t.get('encoding')=='step:'+step['id']:registry[i]=t
   original=selected(entry);counts=query_counts(entry)
   kept,removed=gate(original,registry,counts,visibility)
   changed=deepcopy(entry);changed['task_ids']=kept
   out.append(changed)
   decisions.append({'day':day['name'],'step_id':step['id'],'selected':original,'kept':kept,'removed':removed,'required_channels':{i:channel(registry[i]) if i in registry else None for i in original},'queries':counts})
 return out,decisions
