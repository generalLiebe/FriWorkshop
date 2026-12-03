// 課題57〜59：テーマ4の /api/items を，配列ではなくSQLiteで管理するように書き換えたもの
import express from 'express';
import { db, dbPath } from './db.js';

const app = express();
const PORT = process.env.PORT ?? 3000;

app.use(express.json());                          // JSONボディ（API用）
app.use(express.urlencoded({ extended: false })); // フォームのボディ（name=...&note=...）
app.use(express.static(new URL('./public/', import.meta.url).pathname)); // フォーム画面

// ---- SQL：すべてプレースホルダ（?）付きのプリペアドステートメント ----
const sql = {
  all:    db.prepare('SELECT * FROM items ORDER BY id'),
  get:    db.prepare('SELECT * FROM items WHERE id = ?'),
  insert: db.prepare('INSERT INTO items (name, note) VALUES (?, ?)'),
  update: db.prepare(`UPDATE items SET name = ?, note = ?, updated_at = datetime('now', 'localtime')
                      WHERE id = ?`),
  remove: db.prepare('DELETE FROM items WHERE id = ?'),
};

// ---- 入力チェック ----
const isValidName = (v) => typeof v === 'string' && v.trim() !== '' && v.trim().length <= 50;
const isValidNote = (v) => typeof v === 'string' && v.length <= 200;
const toId = (v) => (/^\d+$/.test(v) ? Number(v) : null);

const notFound = (res, id) =>
  res.status(404).json({ error: 'Not Found', message: `id=${id} のアイテムは存在しません` });
const badRequest = (res, message) => res.status(400).json({ error: 'Bad Request', message });

// 課題57：一覧（DBから取得してJSONで返す）
app.get('/api/items', (req, res) => {
  res.json(sql.all.all());
});

// 1件取得
app.get('/api/items/:id', (req, res) => {
  const id = toId(req.params.id);
  const item = id && sql.get.get(id);
  if (!item) return notFound(res, req.params.id);
  res.json(item);
});

// 追加（API：JSON）
app.post('/api/items', (req, res) => {
  const { name, note = '' } = req.body ?? {};
  if (!isValidName(name)) return badRequest(res, 'name は1〜50文字で指定してください');
  if (!isValidNote(note)) return badRequest(res, 'note は200文字以内の文字列で指定してください');
  const { lastInsertRowid } = sql.insert.run(name.trim(), note);
  const item = sql.get.get(lastInsertRowid);
  res.status(201).location(`/api/items/${item.id}`).json(item);
});

// 課題58：Webフォームからの登録（application/x-www-form-urlencoded）
// 登録後は一覧画面へリダイレクトする（PRGパターン：再読み込みで二重登録しないため）
app.post('/items', (req, res) => {
  const { name, note = '' } = req.body ?? {};
  if (!isValidName(name) || !isValidNote(note)) {
    return res.redirect(303, '/?error=' + encodeURIComponent('名前は1〜50文字，メモは200文字以内で入力してください'));
  }
  const { lastInsertRowid } = sql.insert.run(name.trim(), note);
  res.redirect(303, `/?added=${lastInsertRowid}`);
});

// 課題59：更新（PUT＝全体を置き換え，PATCH＝送った項目だけ変更）
app.put('/api/items/:id', (req, res) => {
  const id = toId(req.params.id);
  if (!id || !sql.get.get(id)) return notFound(res, req.params.id);
  const { name, note = '' } = req.body ?? {};
  if (!isValidName(name)) return badRequest(res, 'PUTでは name（1〜50文字）が必須です');
  if (!isValidNote(note)) return badRequest(res, 'note は200文字以内の文字列で指定してください');
  sql.update.run(name.trim(), note, id);
  res.json(sql.get.get(id));
});

app.patch('/api/items/:id', (req, res) => {
  const id = toId(req.params.id);
  const current = id && sql.get.get(id);
  if (!current) return notFound(res, req.params.id);
  const body = req.body ?? {};
  if ('name' in body && !isValidName(body.name)) return badRequest(res, 'name は1〜50文字で指定してください');
  if ('note' in body && !isValidNote(body.note)) return badRequest(res, 'note は200文字以内の文字列で指定してください');
  const name = 'name' in body ? body.name.trim() : current.name;
  const note = 'note' in body ? body.note : current.note;
  sql.update.run(name, note, id);
  res.json(sql.get.get(id));
});

// 課題59：削除（成功時は204）
app.delete('/api/items/:id', (req, res) => {
  const id = toId(req.params.id);
  const { changes } = id ? sql.remove.run(id) : { changes: 0 };
  if (changes === 0) return notFound(res, req.params.id);
  res.status(204).end();
});

app.use((req, res) => {
  res.status(404).json({ error: 'Not Found', message: `${req.method} ${req.path} は存在しません` });
});

app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status ?? 500;
  res.status(status).json({
    error: status === 400 ? 'Bad Request' : 'Internal Server Error',
    message: status === 400 ? 'リクエストボディが不正です' : 'サーバ内部でエラーが発生しました',
  });
});

app.listen(PORT, () => {
  console.log(`DB: ${dbPath}`);
  console.log(`Server listening on http://localhost:${PORT}`);
});
