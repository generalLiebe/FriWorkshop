# テーマ4：API設計・実装の基礎

[← 概要](../README.md) ｜ [← テーマ2](../theme2/README.md)

課題40〜49の作業内容と証跡をまとめます．curlの生の出力は [`evidence/theme4/`](../evidence/theme4/) に保存しています．

- 実行環境：macOS，Node.js v22.17.1，npm 10.9.2，Express 5.3.0，curl 8.7.1（実行日：2026-11-20 JST）
- ソースコード：[`theme4/api/`](api/)
  - [`hello.js`](api/hello.js)：課題41の最小サーバ
  - [`server.js`](api/server.js)：課題42〜48のAPI（1つのファイルに順に追加していった）
  - [`openapi.yaml`](api/openapi.yaml)：課題49のOpenAPI定義
- 証跡中の `Date` / `ETag` / `Connection` / `Keep-Alive` ヘッダーは，実行のたびに変わるため省略しています．

| 課題 | 内容 | 状態 |
|---|---|---|
| 40 | APIとは何か | ✅ |
| 41 | シンプルなHTTPサーバ | ✅ |
| 42 | GETとクエリパラメータ | ✅ |
| 43 | POSTでJSONを受け取りJSONで応答 | ✅ |
| 44 | 一覧を返すAPI | ✅ |
| 45 | パスパラメータで1件取得 | ✅ |
| 46 | POSTで追加 | ✅ |
| 47 | PUT／PATCHで更新 | ✅ |
| 48 | DELETEで削除 | ✅ |
| 49 | APIドキュメント | ✅（OpenAPIも作成） |

## 準備と起動方法

```
$ mkdir -p theme4/api && cd theme4/api
$ npm init -y
$ npm pkg set type=module          # import構文を使うため
$ npm install express@5
$ node hello.js                    # 課題41
$ node --watch server.js           # 課題42〜48（ファイル保存で自動再起動）
Server listening on http://localhost:3000
```

`node_modules/` は `.gitignore` 済みなので，クローンした後は `npm install` で再生成する．

---

## 40. APIとは何か

API（Application Programming Interface）は，あるソフトウェアの機能やデータを外部のプログラムから使うための窓口（約束事）である．Web APIの代表的な設計スタイルが**REST**で，扱う対象を**リソース**と捉え，それぞれに `/api/items/2` のような**URL**を割り当てる．そのリソースに対して何をするかは**HTTPメソッド**で表し（GET＝取得，POST＝作成，PUT／PATCH＝更新，DELETE＝削除），結果は**ステータスコード**で伝える（200 成功，201 作成，204 内容なし，400 入力不正，404 存在しない）．データは主にJSONでやり取りし，サーバは各リクエストを独立に処理する（**ステートレス**）．（約230字）

| 操作 | メソッド | URL | 成功時 | 主な失敗 |
|---|---|---|---|---|
| 一覧取得 | GET | `/api/items` | 200 | — |
| 1件取得 | GET | `/api/items/:id` | 200 | 404 |
| 作成 | POST | `/api/items` | 201 | 400 |
| 置き換え | PUT | `/api/items/:id` | 200 | 400 / 404 |
| 部分更新 | PATCH | `/api/items/:id` | 200 | 400 / 404 |
| 削除 | DELETE | `/api/items/:id` | 204 | 404 |

---

## 41. シンプルなHTTPサーバ

[`api/hello.js`](api/hello.js)

```js
import express from 'express';

const app = express();
const PORT = process.env.PORT ?? 3000;

app.get('/', (req, res) => {
  res.send('Hello, API!');
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
```

`app.get(パス, 処理)` で「このパスにGETが来たらこの関数を実行する」という**ルーティング**を登録する．`res.send()` に文字列を渡すと `Content-Type: text/html` で返される．

証跡：[`41_hello.txt`](../evidence/theme4/41_hello.txt)

```
$ curl -i http://localhost:3000/
HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: text/html; charset=utf-8
Content-Length: 11

Hello, API!
```

---

## 42. GETリクエストとクエリパラメータ

[`api/server.js`](api/server.js) より

```js
app.get('/api/greet', (req, res) => {
  const { name } = req.query;
  if (typeof name === 'string' && name.trim() !== '') {
    res.json({ message: `Hello, ${name.trim()}!` });
  } else {
    res.json({ message: 'Hello!' });
  }
});
```

`?name=...` の部分は `req.query` にオブジェクトとして入る．`res.json()` はオブジェクトをJSON文字列に変換し，`Content-Type: application/json` を付けて返す．`?name=` のように空のときも「Hello!」を返すようにした．

証跡：[`42_greet.txt`](../evidence/theme4/42_greet.txt)

```
$ curl -i http://localhost:3000/api/greet
HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 20

{"message":"Hello!"}

$ curl -i 'http://localhost:3000/api/greet?name=Ushiama'
HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 29

{"message":"Hello, Ushiama!"}

$ curl -s -G http://localhost:3000/api/greet --data-urlencode 'name=太郎'
{"message":"Hello, 太郎!"}
```

日本語は `--data-urlencode` でURLエンコードして送る（テーマ1の課題16と同じ）．サーバ側では自動でデコードされている．

---

## 43. POSTでJSONを受け取りJSONで応答

```js
app.use(express.json());

app.post('/api/echo', (req, res) => {
  res.json(req.body ?? {});
});
```

**`express.json()` の役割：** リクエストボディはそのままでは単なるバイト列なので，`Content-Type: application/json` のリクエストについてボディを読み取り，`JSON.parse` してJavaScriptのオブジェクトとして `req.body` に入れるミドルウェアである．`app.use()` で全ルートの前に挟んでいる．

- これが無いと `req.body` は `undefined` のままになる．
- `Content-Type` が `application/json` でないリクエストは対象外．下の2つ目の例のように `-H` を付け忘れる（curlの `-d` は既定で `application/x-www-form-urlencoded` になる）と，ボディが解析されず空になる．
- JSONとして壊れているボディは，`express.json()` が400のエラーを投げる．既定ではHTMLのエラーページになるため，エラーハンドラでJSONの400を返すようにした．

証跡：[`43_echo.txt`](../evidence/theme4/43_echo.txt)

```
$ curl -i -X POST http://localhost:3000/api/echo -H 'Content-Type: application/json' -d '{"name":"Ushiama","age":20,"tags":["api","express"]}'
HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 52

{"name":"Ushiama","age":20,"tags":["api","express"]}

$ curl -s -X POST http://localhost:3000/api/echo -d '{"name":"Ushiama"}'
{}

$ curl -i -X POST http://localhost:3000/api/echo -H 'Content-Type: application/json' -d '{"name":'
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 82

{"error":"Bad Request","message":"リクエストボディのJSONが不正です"}
```

---

## 44. 一覧を返すAPI

データベースは使わず，サーバのメモリ上の配列で管理する（サーバを再起動すると初期状態に戻る）．

```js
const items = [
  { id: 1, name: 'りんご' },
  { id: 2, name: 'バナナ' },
  { id: 3, name: 'みかん' },
];
let nextId = 4;

app.get('/api/items', (req, res) => {
  res.json(items);
});
```

証跡：[`44_items.txt`](../evidence/theme4/44_items.txt)

```
$ curl -i http://localhost:3000/api/items
HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 85

[{"id":1,"name":"りんご"},{"id":2,"name":"バナナ"},{"id":3,"name":"みかん"}]
```

---

## 45. パスパラメータで1件取得

```js
const findIndexById = (idParam) => {
  const id = Number(idParam);
  if (!Number.isInteger(id)) return -1;
  return items.findIndex((item) => item.id === id);
};

const notFound = (res, id) =>
  res.status(404).json({ error: 'Not Found', message: `id=${id} のアイテムは存在しません` });

app.get('/api/items/:id', (req, res) => {
  const index = findIndexById(req.params.id);
  if (index === -1) return notFound(res, req.params.id);
  res.json(items[index]);
});
```

パスの `:id` の部分は `req.params.id` に**文字列**として入るので，`Number()` で数値に変換してから比較する（`"2" === 2` は `false` になるため）．数値でない `abc` なども「存在しない」として404を返す．課題47・48でも同じ関数を使う．

証跡：[`45_item_by_id.txt`](../evidence/theme4/45_item_by_id.txt)

```
$ curl -i http://localhost:3000/api/items/2
HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 27

{"id":2,"name":"バナナ"}

$ curl -i http://localhost:3000/api/items/99
HTTP/1.1 404 Not Found
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 76

{"error":"Not Found","message":"id=99 のアイテムは存在しません"}

$ curl -i http://localhost:3000/api/items/abc
HTTP/1.1 404 Not Found
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 77

{"error":"Not Found","message":"id=abc のアイテムは存在しません"}
```

---

## 46. POSTで追加

```js
const isValidName = (name) => typeof name === 'string' && name.trim() !== '';

const badRequest = (res, message) =>
  res.status(400).json({ error: 'Bad Request', message });

app.post('/api/items', (req, res) => {
  const name = req.body?.name;
  if (!isValidName(name)) return badRequest(res, 'name は空でない文字列で指定してください');
  const item = { id: nextId++, name: name.trim() };
  items.push(item);
  res.status(201).location(`/api/items/${item.id}`).json(item);
});
```

- **入力チェック：** `name` が無い・空文字・空白だけ・文字列でない場合は400を返す．
- **IDの採番：** `items.length + 1` だと削除後に重複するので，`nextId` を別に持って増やしていく．
- **201 Created：** 新しいリソースを作ったことを示す．あわせて `Location` ヘッダーで作成したリソースのURLを返している．

証跡：[`46_post_item.txt`](../evidence/theme4/46_post_item.txt)

```
$ curl -i -X POST http://localhost:3000/api/items -H 'Content-Type: application/json' -d '{"name":"ぶどう"}'
HTTP/1.1 201 Created
X-Powered-By: Express
Location: /api/items/4
Content-Type: application/json; charset=utf-8
Content-Length: 27

{"id":4,"name":"ぶどう"}

$ curl -s http://localhost:3000/api/items
[{"id":1,"name":"りんご"},{"id":2,"name":"バナナ"},{"id":3,"name":"みかん"},{"id":4,"name":"ぶどう"}]

$ curl -i -X POST http://localhost:3000/api/items -H 'Content-Type: application/json' -d '{"name":""}'
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 92

{"error":"Bad Request","message":"name は空でない文字列で指定してください"}

$ curl -i -X POST http://localhost:3000/api/items -H 'Content-Type: application/json' -d '{}'
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 92

{"error":"Bad Request","message":"name は空でない文字列で指定してください"}
```

---

## 47. PUT／PATCHで更新

PUTとPATCHの両方を実装した．

```js
// PUT：リソース全体を置き換える（name は必須）
app.put('/api/items/:id', (req, res) => {
  const index = findIndexById(req.params.id);
  if (index === -1) return notFound(res, req.params.id);
  const name = req.body?.name;
  if (!isValidName(name)) return badRequest(res, 'PUTでは name が必須です');
  items[index] = { id: items[index].id, name: name.trim() };
  res.json(items[index]);
});

// PATCH：送られた項目だけを部分的に書き換える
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
```

**PUTとPATCHの違い（一言）：** PUTは「リソース全体を送った内容で**置き換える**」，PATCHは「送った項目だけを**部分的に変更する**」．

そのため，PUTで `{}` を送ると必須の `name` が無いので400になるが，PATCHで `{}` を送ると「何も変えない」として200で現在の内容を返す．今回のアイテムは `name` しか持たないため結果が似て見えるが，項目が増えるほど違いがはっきりする（PUTでは送らなかった項目は消える／既定値に戻るのが本来の意味）．`id` はURLで指定するものなので，どちらでも書き換えない．

証跡：[`47_update_item.txt`](../evidence/theme4/47_update_item.txt)

```
$ curl -s http://localhost:3000/api/items/2
{"id":2,"name":"バナナ"}

$ curl -i -X PUT http://localhost:3000/api/items/2 -H 'Content-Type: application/json' -d '{"name":"完熟バナナ"}'
HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 33

{"id":2,"name":"完熟バナナ"}

$ curl -s http://localhost:3000/api/items/2
{"id":2,"name":"完熟バナナ"}

$ curl -i -X PUT http://localhost:3000/api/items/2 -H 'Content-Type: application/json' -d '{}'
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 66

{"error":"Bad Request","message":"PUTでは name が必須です"}

$ curl -i -X PATCH http://localhost:3000/api/items/2 -H 'Content-Type: application/json' -d '{}'
HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 33

{"id":2,"name":"完熟バナナ"}

$ curl -i -X PATCH http://localhost:3000/api/items/2 -H 'Content-Type: application/json' -d '{"name":"バナナ（徳用）"}'
HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 39

{"id":2,"name":"バナナ（徳用）"}

$ curl -i -X PUT http://localhost:3000/api/items/99 -H 'Content-Type: application/json' -d '{"name":"x"}'
HTTP/1.1 404 Not Found
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 76

{"error":"Not Found","message":"id=99 のアイテムは存在しません"}
```

---

## 48. DELETEで削除

```js
app.delete('/api/items/:id', (req, res) => {
  const index = findIndexById(req.params.id);
  if (index === -1) return notFound(res, req.params.id);
  items.splice(index, 1);
  res.status(204).end();
});
```

204 No Contentは「成功したが返す本文はない」という意味なので，`res.json()` ではなく `res.end()` でボディなしで返す．削除後に同じIDを取得・削除すると404になる．

証跡：[`48_delete_item.txt`](../evidence/theme4/48_delete_item.txt)

```
$ curl -s http://localhost:3000/api/items
[{"id":1,"name":"りんご"},{"id":2,"name":"バナナ（徳用）"},{"id":3,"name":"みかん"},{"id":4,"name":"ぶどう"}]

$ curl -i -X DELETE http://localhost:3000/api/items/2
HTTP/1.1 204 No Content
X-Powered-By: Express


$ curl -s http://localhost:3000/api/items
[{"id":1,"name":"りんご"},{"id":3,"name":"みかん"},{"id":4,"name":"ぶどう"}]

$ curl -i http://localhost:3000/api/items/2
HTTP/1.1 404 Not Found
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 75

{"error":"Not Found","message":"id=2 のアイテムは存在しません"}

$ curl -i -X DELETE http://localhost:3000/api/items/2
HTTP/1.1 404 Not Found
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 75

{"error":"Not Found","message":"id=2 のアイテムは存在しません"}
```

### 補足：共通のエラー処理

どのルートにも一致しないリクエストと，JSONの解析エラーなどもJSONで返すよう，`server.js` の最後に次の2つを置いている．

```js
app.use((req, res) => {
  res.status(404).json({ error: 'Not Found', message: `${req.method} ${req.path} は存在しません` });
});

app.use((err, req, res, next) => {
  const status = err.status ?? 500;
  res.status(status).json({
    error: status === 400 ? 'Bad Request' : 'Internal Server Error',
    message: status === 400 ? 'リクエストボディのJSONが不正です' : 'サーバ内部でエラーが発生しました',
  });
});
```

Expressでは引数が4つ（`err, req, res, next`）の関数がエラーハンドラとして扱われる．

---

## 49. APIドキュメント

OpenAPI（YAML）形式の定義：[`api/openapi.yaml`](api/openapi.yaml)

### 共通事項

| 項目 | 内容 |
|---|---|
| ベースURL | `http://localhost:3000` |
| データ形式 | リクエスト・レスポンスともJSON（`Content-Type: application/json`） |
| データの保存 | メモリ上の配列．サーバを再起動すると初期データ（id 1〜3）に戻る |
| エラーの形式 | `{"error": "<ステータス名>", "message": "<説明>"}` |

**Itemの構造**

| フィールド | 型 | 説明 |
|---|---|---|
| `id` | integer | サーバが自動で採番する．変更不可 |
| `name` | string | アイテム名．空文字・空白だけは不可 |

### エンドポイント一覧

| メソッド | パス | 説明 | 成功 | エラー |
|---|---|---|---|---|
| GET | `/` | 動作確認（`Hello, API!`） | 200 | — |
| GET | `/api/greet` | あいさつを返す | 200 | — |
| POST | `/api/echo` | 送ったJSONをそのまま返す | 200 | 400 |
| GET | `/api/items` | アイテム一覧 | 200 | — |
| POST | `/api/items` | アイテムを追加 | 201 | 400 |
| GET | `/api/items/{id}` | アイテムを1件取得 | 200 | 404 |
| PUT | `/api/items/{id}` | アイテムを置き換え | 200 | 400, 404 |
| PATCH | `/api/items/{id}` | アイテムを部分更新 | 200 | 400, 404 |
| DELETE | `/api/items/{id}` | アイテムを削除 | 204 | 404 |

### GET `/api/greet`

| パラメータ | 場所 | 必須 | 説明 |
|---|---|---|---|
| `name` | クエリ | いいえ | あいさつする相手の名前 |

```
$ curl 'http://localhost:3000/api/greet?name=Ushiama'
200 {"message":"Hello, Ushiama!"}      # name なし → {"message":"Hello!"}
```

### POST `/api/echo`

ボディ：任意のJSON（`Content-Type: application/json` が必要）

```
$ curl -X POST http://localhost:3000/api/echo -H 'Content-Type: application/json' -d '{"name":"Ushiama","age":20}'
200 {"name":"Ushiama","age":20}
400 {"error":"Bad Request","message":"リクエストボディのJSONが不正です"}   # JSONが壊れている場合
```

### GET `/api/items`

```
$ curl http://localhost:3000/api/items
200 [{"id":1,"name":"りんご"},{"id":2,"name":"バナナ"},{"id":3,"name":"みかん"}]
```

### POST `/api/items`

| パラメータ | 場所 | 必須 | 説明 |
|---|---|---|---|
| `name` | ボディ（JSON） | はい | アイテム名（空文字不可） |

```
$ curl -X POST http://localhost:3000/api/items -H 'Content-Type: application/json' -d '{"name":"ぶどう"}'
201 {"id":4,"name":"ぶどう"}             # Location: /api/items/4
400 {"error":"Bad Request","message":"name は空でない文字列で指定してください"}
```

### GET `/api/items/{id}`

| パラメータ | 場所 | 必須 | 説明 |
|---|---|---|---|
| `id` | パス | はい | アイテムのID（整数） |

```
$ curl http://localhost:3000/api/items/2
200 {"id":2,"name":"バナナ"}
404 {"error":"Not Found","message":"id=99 のアイテムは存在しません"}
```

### PUT `/api/items/{id}`

| パラメータ | 場所 | 必須 | 説明 |
|---|---|---|---|
| `id` | パス | はい | アイテムのID |
| `name` | ボディ（JSON） | はい | 新しいアイテム名 |

```
$ curl -X PUT http://localhost:3000/api/items/2 -H 'Content-Type: application/json' -d '{"name":"完熟バナナ"}'
200 {"id":2,"name":"完熟バナナ"}
400 {"error":"Bad Request","message":"PUTでは name が必須です"}
404 {"error":"Not Found","message":"id=99 のアイテムは存在しません"}
```

### PATCH `/api/items/{id}`

| パラメータ | 場所 | 必須 | 説明 |
|---|---|---|---|
| `id` | パス | はい | アイテムのID |
| `name` | ボディ（JSON） | いいえ | 送った場合だけ変更する |

```
$ curl -X PATCH http://localhost:3000/api/items/2 -H 'Content-Type: application/json' -d '{"name":"バナナ（徳用）"}'
200 {"id":2,"name":"バナナ（徳用）"}
400 {"error":"Bad Request","message":"name は空でない文字列で指定してください"}
404 {"error":"Not Found","message":"id=99 のアイテムは存在しません"}
```

### DELETE `/api/items/{id}`

| パラメータ | 場所 | 必須 | 説明 |
|---|---|---|---|
| `id` | パス | はい | アイテムのID |

```
$ curl -X DELETE http://localhost:3000/api/items/2
204 （ボディなし）
404 {"error":"Not Found","message":"id=2 のアイテムは存在しません"}
```
