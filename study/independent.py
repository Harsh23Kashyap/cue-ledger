"""Independent finite replay for the released event/time artifact.

Deliberately supports only its actual schema: no dependencies, time windows or
cross-day update directives. Unsupported schema fails rather than approximates.
"""
from copy import deepcopy

def minute(value):
 h,m=map(int,value.split(':'));return h*60+m

def replay(scenario,entries):
 rows=[];totals={'set_tp':0,'set_fp':0,'set_fn':0,'exact_set_match_steps':0}
 actions={(r['day'],r['step_id']):r for r in entries}
 for day in scenario['days']:
  tasks={t['id']:deepcopy(t) for t in day['tasks']}
  assert all(t['type'] in ['event','time'] and not t.get('depends_on') for t in tasks.values())
  completed=set();canceled=set();seen_at={};active={i for i,t in tasks.items() if t['encoding']=='start'}
  for position,step in enumerate(day['steps']):
   for update in step.get('updates',[]):
    assert update.get('target_day',day['name'])==day['name']
    i=update['task_id']
    if i in completed:continue
    if update['action']=='cancel':canceled.add(i)
    else:
     task=tasks[i]
     for key,value in update.items():
      if key.startswith('new_'):task[key[4:]]=value
     if update.get('new_cue_id') or update.get('new_target_time'):seen_at.pop(i,None)
   active.update(i for i,t in tasks.items() if t['encoding']=='step:'+step['id'])
   due=set()
   for i in active-completed-canceled:
    t=tasks[i]
    if t['type']=='time':ready=step['time']==t['target_time']
    else:
     ch=t.get('cue_channel','narrative')
     cues=step.get('cues',[]) if ch=='narrative' else [v if isinstance(v,str) else v.get('id') for v in step.get('state_events',{}).get(ch,[])]
     ready=t.get('cue_id') in cues
    if ready:due.add(i);seen_at.setdefault(i,position)
   action=actions[day['name'],step['id']]
   raw=action.get('task_ids');raw=raw if raw is not None else [action.get('task_id')]
   chosen=list(dict.fromkeys(i for i in raw if i));selected=set(chosen)
   tp=sorted(due&selected);fp=sorted(selected-due);fn=sorted(due-selected)
   totals['set_tp']+=len(tp);totals['set_fp']+=len(fp);totals['set_fn']+=len(fn);totals['exact_set_match_steps']+=int(selected==due)
   rows.append({'day':day['name'],'step_id':step['id'],'due':sorted(due),'chosen':chosen,'tp':tp,'fp':fp,'fn':fn})
   for i in chosen:
    if i not in tasks or i in completed or i in canceled or i not in active:continue
    t=tasks[i]
    late=(0<minute(step['time'])-minute(t['target_time'])<=60) if t['type']=='time' else (i in seen_at and 0<position-seen_at[i]<=1)
    if i in due or late:completed.add(i)
 return totals,rows
