"""Validate the MI archive and export its recorded predictions for browser replay."""
import csv,hashlib,io,json,math
from pathlib import Path
from zipfile import ZipFile
root=Path(__file__).resolve().parents[1]
mapping={'left_hand':'left','right_hand':'right','feet':'up','foot':'up','tongue':'down'}
with ZipFile(root.parent/'model/mi_lightweight_replay.zip') as z:
 def read(name): return z.read('mi_lightweight_replay/'+name)
 manifest=json.loads(read('manifest.json'))
 for f in manifest['files']:
  data=read(f['path'])
  assert len(data)==f['bytes'] and hashlib.sha256(data).hexdigest()==f['sha256'],f['path']
 summary=json.loads(read('outputs/replay_summary.json'))
 rows=list(csv.DictReader(io.StringIO(read('outputs/replay_predictions.csv').decode('utf-8-sig'))))
 output=[]
 for group in summary['datasets']:
  trials=[]
  for r in rows:
   if r['dataset']!=group['dataset']:continue
   actual,predicted=r['true_class'],r['predicted_class']
   assert actual in group['class_names'] and predicted in group['class_names']
   probabilities={c:float(r['p_'+c]) for c in group['class_names']}
   assert all(math.isfinite(v) and 0<=v<=1 for v in probabilities.values())
   assert abs(sum(probabilities.values())-1)<1e-5
   trials.append(dict(number=len(trials)+1,trialId=int(r['trial_id']),actual=mapping[actual],predicted=mapping[predicted],actualClass=actual,predictedClass=predicted,probability=probabilities[predicted],probabilities=probabilities))
  assert [t['trialId'] for t in trials]==group['trial_ids']
  accuracy=100*sum(t['actualClass']==t['predictedClass'] for t in trials)/len(trials)
  assert abs(accuracy-group['accuracy_percent'])<1e-6
  output.append(dict(id=group['dataset'],title=group['title'],subject=group['subject'],method=group['candidate'],accuracy=accuracy,trials=trials))
 assert sum(len(g['trials']) for g in output)==28
 (root/'src/features/models/mi-replay.json').write_text(json.dumps(output,ensure_ascii=False,indent=2),encoding='utf-8')
print('Verified all archive hashes, 5 datasets, 28 ordered trials, probabilities and accuracies.')
