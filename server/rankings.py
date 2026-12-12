from datetime import datetime, timezone
from math import pow


def install(db):
    db.executescript("""
        CREATE TABLE IF NOT EXISTS activity (
            topic_id TEXT REFERENCES topics(id), visitor TEXT, action TEXT, created TEXT,
            PRIMARY KEY(topic_id,visitor,action));
        CREATE INDEX IF NOT EXISTS activity_time ON activity(created);
        CREATE TABLE IF NOT EXISTS questions (
            topic_id TEXT PRIMARY KEY REFERENCES topics(id), owner TEXT, accepted TEXT REFERENCES replies(id));
    """)


def visitor_id(data):
    visitor = data.get('visitor')
    if not isinstance(visitor, str) or len(visitor) != 32 or not all(ch in '0123456789abcdef' for ch in visitor):
        raise ValueError('浏览器标识无效')
    return visitor


def interact(db, topic, data, stamp):
    visitor = visitor_id(data)
    action = data.get('action')
    if not db.execute('SELECT 1 FROM topics WHERE id=?', (topic,)).fetchone():
        raise LookupError('主题不存在')
    if action == 'accept':
        reply = data.get('reply')
        if not isinstance(reply, str) or not db.execute('SELECT 1 FROM replies r JOIN topics t ON t.id=r.topic_id WHERE r.id=? AND r.topic_id=? AND r.author<>t.author', (reply, topic)).fetchone():
            raise ValueError('请选择本主题中的回复')
        changed = db.execute('UPDATE questions SET accepted=? WHERE topic_id=? AND owner=? AND accepted IS NULL',
                             (reply, topic, visitor))
        if not changed.rowcount:
            raise ValueError('只有发起求助的浏览器可以采纳一次回复')
    elif action in ('view', 'like', 'save'):
        if action == 'view' or data.get('enabled') is True:
            db.execute('INSERT OR IGNORE INTO activity VALUES (?,?,?,?)', (topic, visitor, action, stamp))
        elif data.get('enabled') is False:
            db.execute('DELETE FROM activity WHERE topic_id=? AND visitor=? AND action=?', (topic, visitor, action))
        else:
            raise ValueError('缺少操作状态')
    else:
        raise ValueError('未知操作')
    counts = dict(db.execute('SELECT action,count(*) FROM activity WHERE topic_id=? GROUP BY action', (topic,)))
    mine = [r[0] for r in db.execute('SELECT action FROM activity WHERE topic_id=? AND visitor=?', (topic, visitor))]
    question = db.execute('SELECT owner,accepted FROM questions WHERE topic_id=?', (topic,)).fetchone()
    return dict(counts=counts, mine=mine, owner=bool(question and question[0] == visitor),
                accepted=question[1] if question else None)


def rankings(db):
    now = datetime.now(timezone.utc)
    topics = {}
    for row in db.execute("""SELECT t.id,title,category,kind,substr(body,1,90) AS excerpt,
                            q.topic_id IS NOT NULL AND q.accepted IS NULL AS pending
                            FROM topics t LEFT JOIN questions q ON t.id=q.topic_id"""):
        topics[row['id']] = dict(row)
    weights = {'view': 1, 'like': 3, 'save': 4, 'reply': 5, 'post': 2}
    events = db.execute("""SELECT topic_id,action,created FROM activity
                          UNION ALL SELECT topic_id,'reply',created FROM replies
                          UNION ALL SELECT id,'post',created FROM topics""")
    boards = {'day': {}, 'week': {}, 'classic': {}, 'help': {}}
    for key, action, stamp in events:
        age = max(0, (now - datetime.fromisoformat(stamp)).total_seconds()/3600)
        topic = topics[key]
        for name, hours in [('day',24),('week',168),('classic',None),('help',None)]:
            if hours and age >= hours:
                continue
            if name == 'help' and not topic['pending']:
                continue
            entry = boards[name].setdefault(key, {**topic, 'score':0, 'trend':[0]*7})
            entry['score'] += weights[action] * (pow(.5, age/(hours/2)) if hours else 1)
            window = hours or 168
            if age < window:
                entry['trend'][6-int(age*7/window)] += 1
    result = {}
    for name, entries in boards.items():
        ordered = sorted(entries.values(), key=lambda item: (-item['score'], item['id']))
        result[name] = [{**item,'score':round(item['score'],1)} for item in ordered[:5]]
    result['contributors'] = [dict(r) for r in db.execute("""
        SELECT author, sum(points) AS points FROM (
          SELECT author,2 AS points FROM topics WHERE kind='discussion'
          UNION ALL SELECT author,1 FROM replies
          UNION ALL SELECT r.author,10 FROM questions q JOIN replies r ON r.id=q.accepted
        ) GROUP BY author ORDER BY points DESC,author LIMIT 5""")]
    return result
