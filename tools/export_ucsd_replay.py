import json
from pathlib import Path
from zipfile import ZipFile
root=Path(__file__).resolve().parents[1]
with ZipFile(root.parent/'model/ssvep-ucsd-one-click-reproduction.zip') as z:
 rows=[json.loads(r) for r in z.read('ucsd-offline-reproduction/outputs/classifier-output.jsonl').splitlines()]
out={}
for r in rows:
 assert 1<=r['true_class']<=12 and 1<=r['predicted_class']<=12
 group=out.setdefault(r['subject'],{}).setdefault(r['method'],[])
 assert r['trial_id'] not in [x['id'] for x in group]
 group.append({'id':r['trial_id'],'actual':r['true_class'],'predicted':r['predicted_class']})
assert all(len(t)==180 for s in out.values() for t in s.values())
(root/'src/features/models/ucsd-replay.json').write_text(json.dumps(out,separators=(',',':')),encoding='utf-8')
print({s:{m:len(t) for m,t in methods.items()} for s,methods in out.items()})
