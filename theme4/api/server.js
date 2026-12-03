// 課題42〜48：アイテム管理API（Express v5）
import express from 'express';

const app = express();
const PORT = process.env.PORT ?? 3000;

// 課題43：リクエストボディのJSONを解析して req.body に入れるミドルウェア
// （Content-Type: application/json のリクエストだけが対象．これが無いと req.body は undefined）
app.use(express.json());

// 課題44〜48：データはメモリ上の配列で簡易的に管理する（サーバを再起動すると元に戻る）
const items = [
  { id: 1, name: 'りんご' },
  { id: 2, name: 'バナナ' },
  { id: 3, name: 'みかん' },
];
let nextId = 4;

// name が「空でない文字列」かを調べる
const isValidName = (name) => typeof name === 'string' && name.trim() !== '';

// パスパラメータの :id を整数に変換し，該当アイテムの位置を返す（見つからなければ -1）
const findIndexById = (idParam) => {
  const id = Number(idParam);
  if (!Number.isInteger(id)) return -1;
  return items.findIndex((item) => item.id === id);
};

const notFound = (res, id) =>
  res.status(404).json({ error: 'Not Found', message: `id=${id} のアイテムは存在しません` });

const badRequest = (res, message) =>
  res.status(400).json({ error: 'Bad Request', message });

// 課題41：動作確認用
app.get('/', (req, res) => {
  res.send('Hello, API!');
});

// 課題42：GET /api/greet（?name= があれば名前入りのあいさつ）
app.get('/api/greet', (req, res) => {
  const { name } = req.query;
  if (typeof name === 'string' && name.trim() !== '') {
    res.json({ message: `Hello, ${name.trim()}!` });
  } else {
    res.json({ message: 'Hello!' });
  }
});

// 課題43：POST /api/echo（受け取ったJSONをそのまま返す）
app.post('/api/echo', (req, res) => {
  res.json(req.body ?? {});
});

// 課題44：GET /api/items（一覧）
app.get('/api/items', (req, res) => {
  res.json(items);
});

// 課題45：GET /api/items/:id（1件取得）
app.get('/api/items/:id', (req, res) => {
  const index = findIndexById(req.params.id);
  if (index === -1) return notFound(res, req.params.id);
  res.json(items[index]);
});

// 課題46：POST /api/items（追加）
app.post('/api/items', (req, res) => {
  const name = req.body?.name;
  if (!isValidName(name)) return badRequest(res, 'name は空でない文字列で指定してください');
  const item = { id: nextId++, name: name.trim() };
  items.push(item);
  res.status(201).location(`/api/items/${item.id}`).json(item);
});

// 課題47：PUT /api/items/:id（リソース全体を置き換える．name は必須）
app.put('/api/items/:id', (req, res) => {
  const index = findIndexById(req.params.id);
  if (index === -1) return notFound(res, req.params.id);
  const name = req.body?.name;
  if (!isValidName(name)) return badRequest(res, 'PUTでは name が必須です');
  items[index] = { id: items[index].id, name: name.trim() };
  res.json(items[index]);
});

// 課題47：PATCH /api/items/:id（送られた項目だけを部分的に書き換える）
app.patch('/api/items/:id', (req, res) => {
  const index = findIndexById(req.params.id);
  if (index === -1) return notFound(res, req.params.id);
  const body = req.body ?? {};
  if ('name' in body) {
    if (!isValidName(body.name)) return badRequest(res, 'name は空でない文字列で指定してください');
    items[index].name = body.name.trim();
  }
  res.json(items[index]);
});

// 課題48：DELETE /api/items/:id（削除．成功時は204でボディなし）
app.delete('/api/items/:id', (req, res) => {
  const index = findIndexById(req.params.id);
  if (index === -1) return notFound(res, req.params.id);
  items.splice(index, 1);
  res.status(204).end();
});

// どのルートにも一致しなかった場合
app.use((req, res) => {
  res.status(404).json({ error: 'Not Found', message: `${req.method} ${req.path} は存在しません` });
});

// エラーハンドラ（例：壊れたJSONを送られたとき express.json() が400のエラーを投げる）
app.use((err, req, res, next) => {
  const status = err.status ?? 500;
  res.status(status).json({
    error: status === 400 ? 'Bad Request' : 'Internal Server Error',
    message: status === 400 ? 'リクエストボディのJSONが不正です' : 'サーバ内部でエラーが発生しました',
  });
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
