import json
from datetime import datetime, timedelta, timezone
import rankings
import tempfile
import threading
import unittest
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from forum import Handler, Store, ThreadingHTTPServer


class ForumTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.path = Path(self.tmp.name) / 'forum.sqlite3'
        self.store = Store(self.path)

    def tearDown(self):
        self.tmp.cleanup()

    def topic(self, **overrides):
        return self.store.create(dict(title='A reproducible test', body='A detailed experiment record.',
                                      author='Researcher', category='hardware', **overrides))

    def test_heat_windows_and_unique_activity(self):
        key = self.topic()
        now = datetime.now(timezone.utc)
        with self.store.connect() as db:
            db.execute('UPDATE topics SET created=? WHERE id=?', ((now-timedelta(days=2)).isoformat(), key))
            result = rankings.rankings(db)
            self.assertNotIn(key, [r['id'] for r in result['day']])
            self.assertIn(key, [r['id'] for r in result['week']])
            for action in ('view', 'view', 'like', 'save'):
                state = rankings.interact(db, key, dict(visitor='a'*32, action=action, enabled=True), now.isoformat())
            self.assertEqual(state['counts'], dict(view=1, like=1, save=1))
            self.assertEqual(rankings.rankings(db)['classic'][0]['score'], 10)
            rankings.interact(db, key, dict(visitor='a'*32, action='like', enabled=False), now.isoformat())
            self.assertEqual(rankings.rankings(db)['day'][0]['score'], 5)

    def test_question_ownership_and_points(self):
        key = self.topic(question=True, visitor='a'*32)
        reply = self.store.create(dict(author='Helper', body='Answer'), key)
        with self.store.connect() as db:
            self.assertEqual(rankings.rankings(db)['help'][0]['id'], key)
            def accept(visitor):
                return rankings.interact(db, key, dict(visitor=visitor, action='accept', reply=reply), '')
            with self.assertRaises(ValueError):
                accept('b'*32)
            self.assertEqual(accept('a'*32)['accepted'], reply)
            with self.assertRaises(ValueError):
                accept('a'*32)
            result = rankings.rankings(db)
            self.assertFalse(result['help'])
            self.assertEqual(result['contributors'][0], dict(author='Helper', points=11))
        self.assertEqual(self.store.detail(key)['topic']['question'], 'resolved')

    def test_persistence_and_seed_idempotency(self):
        id_ = self.topic()
        self.store.create({'author': 'Another developer', 'body': 'Confirmed on my setup.'}, id_)
        reopened = Store(self.path)
        self.assertEqual(reopened.list({})['total'], 4)
        self.assertEqual(reopened.detail(id_)['replies'][0]['body'], 'Confirmed on my setup.')
        self.assertEqual(reopened.list({})['replyCount'], 1)

    def test_filter_sort_and_literal_search(self):
        id_ = self.topic()
        self.assertEqual(self.store.list({'category': ['hardware']})['topics'][0]['id'], id_)
        self.assertEqual(self.store.list({'q': ['reproducible']})['total'], 1)
        self.assertEqual(self.store.list({'q': ["%' OR 1=1 --"]})['total'], 0)
        self.store.create({'author': 'Reply author', 'body': 'A reply'}, id_)
        self.assertNotIn(id_, [t['id'] for t in self.store.list({'sort': ['unanswered']})['topics']])
        self.assertEqual(self.store.list({})['topics'][0]['id'], id_)

    def test_invalid_writes_leave_database_unchanged(self):
        for data in [None, {}, {'author': ' ', 'body': 'long enough text'},
                     {'author': '平台知识库', 'body': 'long enough text'},
                     {'author': 'a', 'body': 'long enough text', 'title': 'valid title', 'category': 'invalid'}]:
            if data is None:
                continue
            with self.assertRaises(ValueError):
                self.store.create(data)
        with self.assertRaises(LookupError):
            self.store.create({'author': 'a', 'body': 'reply'}, 'missing')
        self.assertEqual(self.store.list({})['total'], 3)

    def test_pagination(self):
        for i in range(22):
            self.topic()
        first = self.store.list({})
        second = self.store.list({'page': ['2']})
        self.assertEqual((len(first['topics']), len(second['topics'])), (20, 5))
        self.assertFalse({r['id'] for r in first['topics']} & {r['id'] for r in second['topics']})

    def test_http_contract_and_cross_origin_rejection(self):
        server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
        server.store = self.store
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        base = f'http://127.0.0.1:{server.server_port}'
        payload = json.dumps(dict(title='HTTP topic', body='A complete HTTP test.', author='Visitor', category='general')).encode()
        try:
            with urlopen(base + '/api/forum/topics') as response:
                self.assertEqual(json.load(response)['total'], 3)
            request = Request(base+'/api/forum/topics', data=payload,
                              headers={'Content-Type': 'application/json', 'Origin': base})
            with urlopen(request) as response:
                self.assertEqual(response.status, 201)
                id_ = json.load(response)['id']
            with urlopen(base+'/api/forum/topics/'+id_) as response:
                self.assertEqual(json.load(response)['topic']['author'], 'Visitor')
            request.add_header('Origin', 'https://external.example')
            with self.assertRaises(HTTPError) as caught:
                urlopen(request)
            self.assertEqual(caught.exception.code, 403)
            bad = Request(base+'/api/forum/topics', data=b'[]', headers={'Content-Type': 'application/json'})
            with self.assertRaises(HTTPError) as caught:
                urlopen(bad)
            self.assertEqual(caught.exception.code, 400)
        finally:
            server.shutdown()
            server.server_close()
            thread.join()


if __name__ == '__main__':
    unittest.main()
