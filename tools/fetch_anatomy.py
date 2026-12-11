import urllib.request,json,hashlib,concurrent.futures
from pathlib import Path
root=Path(__file__).resolve().parents[1]/'.local/anatomy'; root.mkdir(parents=True,exist_ok=True)
p=json.loads((Path(__file__).resolve().parents[1]/'public/anatomy-provenance.json').read_text(encoding='utf-8'))
(root/'provenance.json').write_text(json.dumps(p,indent=2),encoding='utf-8')
print(json.dumps(p['corticalSegmentation']['labelGroups']))
def get(f):
 dest=root/f['cacheFilename']
 data=dest.read_bytes() if dest.exists() else urllib.request.urlopen(f['url'],timeout=90).read()
 assert hashlib.sha256(data).hexdigest()==f['sha256'], f['path']
 dest.write_bytes(data)
 return dest.name
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
 for n in pool.map(get,p['provenance']['sourceFiles']): print(n)
