"""Load the read-only examples into a forum DB, without generating any user activity."""
import json
import os
import subprocess
from forum import ROOT, Store


def seed(store, data):
    day = {e['id']: (i, e['score'], json.dumps(e['trend']))
           for i, e in enumerate(data['rankings']['day'], 1)}
    with store.connect() as db:
        db.execute('UPDATE forum_examples SET day_rank=NULL,day_score=NULL,trend=NULL')
        for topic in data['topics']:
            key = topic['id']
            if not key.startswith('example-') or topic['kind'] != 'example':
                raise ValueError('Expected an example')
            db.execute('INSERT OR IGNORE INTO forum_examples(id,payload) VALUES(?,?)',
                       (key, json.dumps(topic, ensure_ascii=False)))
            if key in day:
                db.execute('UPDATE forum_examples SET day_rank=?,day_score=?,trend=? WHERE id=?',
                           (*day[key], key))


if __name__ == '__main__':
    data = json.loads(subprocess.check_output([
        'node', '--experimental-strip-types', '--input-type=module', '-e',
        "import {examples} from './src/features/forum/demo.ts'; console.log(JSON.stringify(examples()))"
    ], cwd=ROOT))
    store = Store(os.environ.get('FORUM_DB', str(ROOT / '.local/forum.sqlite3')))
    seed(store, data)
    print(store.path, store.list({})['total'], 'topics')
