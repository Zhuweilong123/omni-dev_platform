"""Local/shared forum service. Python standard library only; SQLite persists posts."""
import argparse
import rankings
import json
import os
import sqlite3
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

ROOT = Path(__file__).resolve().parents[1]
CATEGORIES = ('general', 'acquisition', 'models', 'hardware', 'applications')


def now():
    return datetime.now(timezone.utc).isoformat()


class Store:
    def __init__(self, path):
        self.path = str(path)
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        with self.connect() as db:
            db.executescript('''
                CREATE TABLE IF NOT EXISTS topics (
                    id TEXT PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL,
                    author TEXT NOT NULL, category TEXT NOT NULL, created TEXT NOT NULL,
                    updated TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'discussion');
                CREATE TABLE IF NOT EXISTS replies (
                    id TEXT PRIMARY KEY, topic_id TEXT NOT NULL REFERENCES topics(id),
                    author TEXT NOT NULL, body TEXT NOT NULL, created TEXT NOT NULL);
                CREATE INDEX IF NOT EXISTS replies_topic ON replies(topic_id);
                CREATE INDEX IF NOT EXISTS topics_updated ON topics(updated);
            ''')
            db.executescript("""
                CREATE TABLE IF NOT EXISTS forum_examples(
                    id TEXT PRIMARY KEY, payload TEXT NOT NULL, day_rank INTEGER UNIQUE,
                    day_score INTEGER, trend TEXT);
                CREATE VIEW IF NOT EXISTS forum_feed AS
                SELECT t.*, NULL AS sample FROM topics t
                UNION ALL
                SELECT id,json_extract(payload,'$.title'),json_extract(payload,'$.body'),
                    json_extract(payload,'$.author'),json_extract(payload,'$.category'),
                    json_extract(payload,'$.created'),json_extract(payload,'$.updated'),
                    'example',payload FROM forum_examples;
            """)
            rankings.install(db)
            # Editorial starter material, explicitly distinguished from user discussions.
            seeds = [
                ('welcome', '欢迎来到脑域开发者论坛', 'general',
                 '这里用于交流脑电采集、模型复现、设备使用与应用开发经验。\n\n提问时建议写清：目标、设备型号、软件版本、复现步骤、预期结果和实际结果。日志请先移除密钥、个人信息和参与者信息。\n\n分享经验时，注明数据来源、实验条件与适用范围。当前采用昵称参与，昵称不代表已认证身份。'),
                ('recording', '分享一次采集实验，哪些信息值得一起记录？', 'acquisition',
                 '一段波形需要实验条件才能被准确理解。分享采集经验时，可以附上以下记录。\n\n1. 设备型号、实际采样率、通道顺序、电极位置与参考设置。\n2. 参与者任务、试次安排、事件码含义及时间戳。\n3. 信号质量检查、坏通道与伪迹处理方法。\n4. 文件格式、时长及测试文件回读结果。\n\n平台的“脑电设备”页面提供按产品保存和导出的准备清单，可以作为记录起点。'),
                ('replay', '模型回放与实时脑控，分享时如何说明边界？', 'models',
                 '使用已有数据进行模型回放，可以观察预测结果如何映射到应用操作。实时脑控还需要设备连接、在线采集、预处理与连续推理。\n\n分享结果时，请说明数据来自回放还是实时采集，使用哪个数据集、划分方式、模型和窗口长度，并同时描述错误案例。\n\n平台已有数据、模型与应用工作区，可从脑区图谱进入相应资源。')
            ]
            stamp = now()
            for id_, title, category, body in seeds:
                db.execute('INSERT OR IGNORE INTO topics VALUES (?,?,?,?,?,?,?,?)',
                           (id_, title, body, '平台知识库', category, stamp, stamp, 'guide'))

    @contextmanager
    def connect(self):
        db = sqlite3.connect(self.path, timeout=10)
        db.row_factory = sqlite3.Row
        db.execute('PRAGMA foreign_keys=ON')
        try:
            with db:
                yield db
        finally:
            db.close()

    @staticmethod
    def text(data, key, minimum, maximum):
        value = data.get(key)
        if not isinstance(value, str) or not minimum <= len(value.strip()) <= maximum:
            raise ValueError(f'{key} 需填写 {minimum}–{maximum} 个字符')
        return value.strip()

    def create(self, data, topic_id=None):
        author = self.text(data, 'author', 1, 30)
        body = self.text(data, 'body', 1 if topic_id else 10, 10000)
        if author == '平台知识库':
            raise ValueError('请使用自己的昵称')
        id_, stamp = uuid.uuid4().hex, now()
        with self.connect() as db:
            if topic_id:
                if not db.execute('SELECT 1 FROM topics WHERE id=?', (topic_id,)).fetchone():
                    raise LookupError('主题不存在')
                db.execute('INSERT INTO replies VALUES (?,?,?,?,?)', (id_, topic_id, author, body, stamp))
                db.execute('UPDATE topics SET updated=? WHERE id=?', (stamp, topic_id))
            else:
                title = self.text(data, 'title', 4, 100)
                category = data.get('category')
                if category not in CATEGORIES:
                    raise ValueError('请选择有效分类')
                db.execute('INSERT INTO topics VALUES (?,?,?,?,?,?,?,?)',
                           (id_, title, body, author, category, stamp, stamp, 'discussion'))
                if data.get('question') is True:
                    db.execute('INSERT INTO questions VALUES (?,?,NULL)', (id_, rankings.visitor_id(data)))
        return id_

    def list(self, query):
        q = query.get('q', [''])[0].strip()[:100]
        category = query.get('category', [''])[0]
        sort = query.get('sort', ['active'])[0]
        try:
            page = max(1, min(100000, int(query.get('page', ['1'])[0])))
        except ValueError:
            page = 1
        clauses, params = [], []
        if category in CATEGORIES:
            clauses.append('t.category=?'); params.append(category)
        if q:
            clauses.append('(instr(lower(t.title),lower(?))>0 OR instr(lower(t.body),lower(?))>0)')
            params.extend([q, q])
        where = ' WHERE ' + ' AND '.join(clauses) if clauses else ''
        if sort == 'unanswered':
            where += (' AND ' if where else ' WHERE ') + 't.sample IS NULL AND NOT EXISTS (SELECT 1 FROM replies r WHERE r.topic_id=t.id)'
        order = 't.created DESC, t.id' if sort == 'newest' else 't.updated DESC, t.id'
        with self.connect() as db:
            total = db.execute('SELECT count(*) FROM forum_feed t' + where, params).fetchone()[0]
            rows = db.execute("SELECT t.id,t.title,t.author,t.category,t.created,t.updated,t.kind,json_extract(t.sample,'$.view') AS view,json_extract(t.sample,'$.like') AS [like],json_extract(t.sample,'$.question') AS sampleQuestion,(SELECT CASE WHEN accepted IS NULL THEN 'pending' ELSE 'resolved' END FROM questions WHERE topic_id=t.id) AS question,substr(t.body,1,140) AS excerpt,"
                              "coalesce(json_array_length(t.sample,'$.replies'),(SELECT count(*) FROM replies r WHERE r.topic_id=t.id)) AS replies FROM forum_feed t" + where +
                              ' ORDER BY ' + order + ' LIMIT 20 OFFSET ?', [*params, (page-1)*20]).fetchall()
            counts = dict(db.execute('SELECT category,count(*) FROM forum_feed GROUP BY category').fetchall())
            reply_count = db.execute("SELECT count(*) + (SELECT coalesce(sum(json_array_length(payload,'$.replies')),0) FROM forum_examples) FROM replies").fetchone()[0]
        return dict(topics=[dict(r) for r in rows], total=total, page=page, counts=counts, replyCount=reply_count)

    def detail(self, id_):
        with self.connect() as db:
            sample = db.execute('SELECT payload FROM forum_examples WHERE id=?', (id_,)).fetchone()
            if sample:
                topic = json.loads(sample[0])
                replies = topic.pop('replies')
                return dict(topic=topic, replies=replies)
            topic = db.execute("SELECT t.*, (SELECT CASE WHEN accepted IS NULL THEN 'pending' ELSE 'resolved' END FROM questions WHERE topic_id=t.id) AS question FROM topics t WHERE id=?", (id_,)).fetchone()
            if topic is None:
                raise LookupError('主题不存在或已移除')
            replies = db.execute('SELECT * FROM replies WHERE topic_id=? ORDER BY created,id', (id_,)).fetchall()
        return dict(topic=dict(topic), replies=[dict(r) for r in replies])


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT / 'dist'), **kwargs)

    def response(self, status, value):
        payload = json.dumps(value, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Content-Length', str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def do_GET(self):
        url = urlsplit(self.path)
        if not url.path.startswith('/api/'):
            return super().do_GET()
        try:
            if url.path == '/api/forum/rankings':
                with self.server.store.connect() as db:
                    db.execute('BEGIN')
                    result = rankings.rankings(db)
                    result['sampleDay'] = [
                        dict(id=row['id'], title=row['title'], excerpt=row['body'][:90],
                             score=row['day_score'], trend=json.loads(row['trend']))
                        for row in db.execute("""SELECT f.id,f.title,f.body,e.day_score,e.trend
                            FROM forum_examples e JOIN forum_feed f ON f.id=e.id
                            WHERE e.day_rank IS NOT NULL ORDER BY e.day_rank LIMIT 5""")]
            elif url.path == '/api/forum/topics':
                result = self.server.store.list(parse_qs(url.query))
            elif url.path.startswith('/api/forum/topics/'):
                result = self.server.store.detail(url.path.removeprefix('/api/forum/topics/'))
            else:
                return self.response(404, {'error': '接口不存在'})
            self.response(200, result)
        except LookupError as exc:
            self.response(404, {'error': str(exc)})
        except sqlite3.Error:
            self.response(503, {'error': '论坛数据暂时不可用，请稍后重试'})

    def do_POST(self):
        # JSON-only, same-origin writes; no credential or cross-origin API support.
        origin = self.headers.get('Origin')
        if origin and urlsplit(origin).netloc != self.headers.get('Host'):
            return self.response(403, {'error': '不接受跨站提交'})
        if self.headers.get('Content-Type', '').split(';')[0] != 'application/json':
            return self.response(415, {'error': '需要 JSON 格式'})
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= 65536:
                return self.response(413, {'error': '内容超出提交大小限制'})
            data = json.loads(self.rfile.read(size))
            if not isinstance(data, dict):
                raise ValueError('提交内容无效')
            path = urlsplit(self.path).path
            if path.startswith('/api/forum/topics/') and path.endswith('/activity'):
                topic_id = path.removeprefix('/api/forum/topics/').removesuffix('/activity')
                with self.server.store.connect() as db:
                    result = rankings.interact(db, topic_id, data, now())
                return self.response(200, result)
            if path == '/api/forum/topics':
                id_ = self.server.store.create(data)
            elif path.startswith('/api/forum/topics/') and path.endswith('/replies'):
                topic_id = path.removeprefix('/api/forum/topics/').removesuffix('/replies')
                id_ = self.server.store.create(data, topic_id)
            else:
                return self.response(404, {'error': '接口不存在'})
            self.response(201, {'id': id_})
        except (ValueError, UnicodeError) as exc:
            self.response(400, {'error': str(exc)})
        except LookupError as exc:
            self.response(404, {'error': str(exc)})
        except sqlite3.Error:
            self.response(503, {'error': '保存失败，请稍后重试'})

    def list_directory(self, path):
        self.send_error(404)
        return None


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=8787)
    parser.add_argument('--host', default='127.0.0.1')
    parser.add_argument('--db', default=os.environ.get('FORUM_DB', str(ROOT / '.local/forum.sqlite3')))
    args = parser.parse_args()
    server = ThreadingHTTPServer((args.host, args.port), Handler)
    server.store = Store(args.db)
    print(f'Forum ready: http://{args.host}:{args.port} (database: {args.db})', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
