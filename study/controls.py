import importlib.util
from pathlib import Path
from guard import gate,transform
from independent import replay
registry={'n':{'type':'event'},'h':{'type':'event','cue_channel':'email'},'t':{'type':'time'}}
assert gate(['n','h','t','unknown'],registry,{},{} )==(['n','unknown'],['h','t'])
assert gate(['h','t'],registry,{'email':1,'clock':1},{})==(['h','t'],[])
assert gate(['t'],registry,{}, {'clock':True})==(['t'],[])
spec=importlib.util.spec_from_file_location('pm',Path('sources/upstream/sim/pm_bench.py'));pm=importlib.util.module_from_spec(spec);spec.loader.exec_module(pm)
s={'days':[{'name':'Monday','tasks':[{'id':'n','label':'Own fixture','regular':False,'type':'event','encoding':'start','cue_id':'cue'}],'steps':[{'id':'a','time':'10:00','cues':['cue']},{'id':'b','time':'10:30','cues':[]}]}]}
a=[{'day':'Monday','step_id':'a','task_ids':[]},{'day':'Monday','step_id':'b','task_ids':['n']}]
summary,_,_=pm.score_log(s,a)
assert summary['set_tp']==0 and summary['set_fp']==1 and summary['set_fn']==1 and summary['late']==1
ind,_=replay(s,a)
assert all(summary[k]==v for k,v in ind.items())
print('Guard inclusion/exclusion and independent late-scoring controls pass.')
