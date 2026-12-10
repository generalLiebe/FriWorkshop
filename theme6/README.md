# テーマ6：ユーザ認証とセッション管理

[← 概要](../README.md) ｜ [← テーマ5](../theme5/README.md)

課題60〜69の作業内容と証跡をまとめます．コマンドの生の出力とスクリーンショットは [`evidence/theme6/`](../evidence/theme6/) に保存しています．

- 実行環境：macOS，Node.js v22.17.1（`node:sqlite`，`node:crypto`），Express 5.3.0，express-session 1.19.0，OpenSSL 3.6.2，curl 8.7.1，Chrome（ヘッドレスモード）（実行日：2026-12-11 JST）
- ソースコード：[`theme6/app/`](app/)
  - [`server.js`](app/server.js)：登録・ログイン・ログアウト・セッション・認証が必要なAPI（課題63〜68），CSRF・XSS対策（課題69）
  - [`password.js`](app/password.js)：パスワードのハッシュ化と照合（課題62〜64）
  - [`db.js`](app/db.js)：ユーザ情報のDB（テーマ5と同じく `node:sqlite`）
  - [`public/`](app/public/)：ログイン・登録画面（`index.html`）とマイページ（`mypage.html`）
  - [`.env.example`](app/.env.example)：環境変数のひな形
- 次のものはコミットしていない（`.gitignore` 済み）．
  - `.env`：セッションの秘密鍵．課題の指示通り，ソースコードには書かず環境変数から読み込む．
  - `certs/`：HTTPS用の自己署名証明書と秘密鍵．`npm run cert` で各自作成する．
  - `data/auth.db`：ユーザ情報のDB．初回起動時に自動で作成される．
- 証跡中の `Date` / `ETag` / `Connection` / `Keep-Alive` ヘッダーは省略しています．ユーザ名・パスワードはすべて動作確認用のダミーです．

| 課題 | 内容 | 状態 |
|---|---|---|
| 60 | 認証と認可の違い | ✅ |
| 61 | セッションとクッキーの仕組み | ✅ |
| 62 | パスワードの安全な保存 | ✅ |
| 63 | ユーザ登録API | ✅ |
| 64 | ログインAPI | ✅ |
| 65 | セッション管理 | ✅ |
| 66 | クッキー属性の設定と確認 | ✅ |
| 67 | ログアウト処理 | ✅ |
| 68 | 認証が必要なAPI | ✅ |
| 69 | CSRF・XSS対策 | ✅ |

## 起動方法

```
$ cd theme6/app
$ npm install
$ cp .env.example .env
$ node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
（表示された文字列を .env の SESSION_SECRET= の後ろに貼り付ける）
$ npm run cert              # HTTPS用の自己署名証明書を certs/ に作る（最初の1回だけ）
$ npm start
Server listening on https://localhost:3443
```

- `npm start` は `node --env-file-if-exists=.env ...` を実行しており，`.env` の内容が環境変数として読み込まれる．`SESSION_SECRET` が無い場合は，エラーメッセージを出して起動しない．
- 課題66の `Secure` 属性を付けたクッキーはHTTPSでしか送られないため，サーバはHTTPSで起動している．自分で作った証明書なので，ブラウザで https://localhost:3443 を開くと「この接続ではプライバシーが保護されません」と表示される．「詳細設定」→「localhost にアクセスする（安全ではありません）」で進める．curlでは `-k` を付けて証明書の確認を省略している．

---

## 60. 認証と認可の違い

**認証（Authentication）**は「あなたは誰か」を確かめることで，ユーザ名とパスワード，指紋，ワンタイムコードなどで本人であることを確認する．**認可（Authorization）**は「あなたは何をしてよいか」を決めることで，認証済みのユーザに対し，そのページの閲覧や，データの編集・削除などの権限があるかを判断する．Webサービスでは，まずログインで認証を行い，その後の各リクエストで「ログインしているか」「この操作をしてよい立場か」（例：自分の投稿だけ編集できる，管理者だけがユーザを削除できる）を確かめる，という順に使い分ける．HTTPのステータスコードでも，認証されていない場合は401 Unauthorized，認証はされているが権限が無い場合は403 Forbiddenと区別される．（約290字）

| | 認証（Authentication） | 認可（Authorization） |
|---|---|---|
| 確かめること | 本人かどうか（誰か） | その操作をしてよいか（何ができるか） |
| 例 | ログイン，二要素認証 | 管理者だけが使える画面，自分のデータだけ編集できる |
| 失敗したとき | 401 Unauthorized | 403 Forbidden |
| 順番 | 先 | 後（認証の結果をもとに判断する） |

このテーマのアプリでは，課題63〜65が認証，課題68の `requireAuth`（ログインしている人だけ通す）が最も単純な認可にあたる．

---

## 61. セッションとクッキーの仕組み

HTTPはステートレス（テーマ1）なので，サーバは前のリクエストと次のリクエストが同じ人からのものか分からない．そこで「ログイン済み」という状態を覚えておくために，セッションとクッキーを組み合わせて使う．

| | クッキー（Cookie） | セッション（Session） |
|---|---|---|
| 保存場所 | **ブラウザ** | **サーバ**（メモリ，DB，Redisなど） |
| 中身 | 小さな文字列（名前と値） | ログイン中のユーザID などの情報 |
| 仕組み | サーバが `Set-Cookie` ヘッダーで渡し，ブラウザが以後のリクエストに `Cookie` ヘッダーで付けて送る | ランダムで推測できないID（セッションID）で区別する |
| 役割 | セッションIDを運ぶ「入れ物」 | ユーザの状態を覚えておく「記録」 |

ログインからの流れは次の通り（課題65で実際に確認した）．

```
ブラウザ                                             サーバ
   │ POST /api/login（ユーザ名・パスワード）              │
   │ ───────────────────────────────────────────────▶ │ パスワードを照合
   │                                                  │ セッションを作る：{ userId: 1 }（ID: abc123）
   │ ◀─────────────────────────────────────────────── │
   │  Set-Cookie: sid=abc123; HttpOnly; Secure; ...   │
   │                                                  │
   │ GET /api/me                                      │
   │  Cookie: sid=abc123                              │
   │ ───────────────────────────────────────────────▶ │ abc123 のセッションを探す → userId: 1
   │ ◀─────────────────────────────────────────────── │ 200 { id: 1, username: "taro" }
```

クッキーにはセッションIDしか入っておらず，ユーザIDなどの中身はサーバ側にある．そのため，ログアウトするときはサーバ側のセッションを消すだけで，そのIDは使えなくなる（課題67）．

### トークン方式（JWT）との違い

**JWT（JSON Web Token）**は，ユーザIDや有効期限などの情報そのものを文字列に入れ，サーバの秘密鍵で署名したもの．クライアントはこれを `Authorization: Bearer <トークン>` ヘッダーなどで送り，サーバは署名を確かめるだけで誰からのリクエストかが分かる．

| | セッション方式（今回） | トークン方式（JWT） |
|---|---|---|
| ログイン情報を持つ場所 | サーバ（クライアントはIDだけ） | トークンの中（クライアントが持つ） |
| サーバの記録 | 必要 | 不要（署名の確認だけ） |
| すぐに無効にする（ログアウト等） | サーバのセッションを消せばよい | 有効期限まで使えてしまう（別に無効リストを持つ必要がある） |
| 向いている場面 | 1つのサーバで動くWebサイト | スマホアプリ，複数のサーバ・サービスにまたがるAPI |

JWTはサーバ側に状態を持たなくてよい反面，盗まれると期限まで悪用されうるので，有効期限を短くするなどの注意が必要になる．

---

## 62. パスワードの安全な保存

### 生のパスワードを保存する危険性

DBにパスワードをそのまま保存すると，DBの中身が漏れた（不正アクセス，バックアップの流出，内部の人の持ち出しなど）瞬間に，全員のパスワードがそのまま知られてしまう．多くの人は複数のサービスで同じパスワードを使い回しているため，被害は他のサービスにも広がる（パスワードリスト攻撃）．また，管理者も利用者のパスワードを見られる状態になってしまう．

### ハッシュ化とソルト

- **ハッシュ化**：パスワードを，元に戻せない一方向の計算（ハッシュ関数）で別の値に変換して保存する．ログイン時は，入力されたパスワードを同じ方法で変換し，保存してある値と一致するかで照合する．DBが漏れても，元のパスワードは直接は分からない．
- **ソルト**：ユーザごとに異なるランダムな値を，パスワードに混ぜてからハッシュ化する．ソルトが無いと，同じパスワードの人は同じハッシュ値になり，「よく使われるパスワードとそのハッシュ値の一覧表」（レインボーテーブル）を使ってまとめて見破られてしまう．ソルトがあれば，同じパスワードでもハッシュ値は人ごとに異なり，攻撃者は1人ずつ総当たりするしかなくなる．ソルトは秘密にする必要はなく，ハッシュ値と一緒にDBに保存してよい．

### SHA-256をそのまま使ってはいけない理由

SHA-256などの汎用ハッシュ関数は，ファイルの改ざんチェックなどのために**できるだけ速く計算できる**よう作られている．GPUを使えば1秒間に数十億回も計算できるため，DBが漏れた後に「8文字のパスワードを全部試す」ような総当たりが現実的な時間で終わってしまう．ソルトを付けても，1人あたりの総当たりが速いことに変わりはない．

### パスワード保存に適したアルゴリズム

パスワード用のハッシュ関数は，わざと**計算に時間（とメモリ）がかかる**ように作られており，その重さをパラメータで調整できる．正しいユーザのログイン1回には0.1〜0.2秒程度でも，攻撃者が何十億回も試すには膨大な時間がかかる．

| アルゴリズム | 特徴 |
|---|---|
| **Argon2id** | 2015年のPassword Hashing Competitionの優勝方式．計算時間とメモリ量の両方を調整でき，現在の第一候補 |
| **scrypt** | 大量のメモリを使うので，GPUや専用回路での並列計算がしにくい．**Node.js標準の `crypto` に入っている** |
| **bcrypt** | 1999年からある実績のある方式．入力が72バイトまでしか使われない点に注意 |

今回は追加のインストールが不要な **scrypt**（`crypto.scrypt`）を使い，OWASP（Webセキュリティの団体）の推奨値 N=2^17，r=8，p=1 を設定した．1回のハッシュ化に約0.17秒かかっている（課題64の時間計測）．

---

## 63. ユーザ登録API

### パスワードのハッシュ化（[`app/password.js`](app/password.js)）

```js
import { scrypt, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);

// scrypt のパラメータ（OWASP Password Storage Cheat Sheet の推奨値：N=2^17, r=8, p=1）
const LOG_N = 17;
const R = 8;
const P = 1;
const KEY_LEN = 64;        // 出力するハッシュの長さ（バイト）
const SALT_LEN = 16;       // ソルトの長さ（バイト）

const options = (logN, r, p) => ({ N: 2 ** logN, r, p, maxmem: 256 * 1024 * 1024 });

// パスワード → 保存用の文字列「scrypt$17$8$1$<ソルト>$<ハッシュ>」
export async function hashPassword(password) {
  const salt = randomBytes(SALT_LEN);                      // ユーザごとに異なるランダムなソルト
  const hash = await scryptAsync(password, salt, KEY_LEN, options(LOG_N, R, P));
  return ['scrypt', LOG_N, R, P, salt.toString('base64'), hash.toString('base64')].join('$');
}
```

- `crypto.scrypt` は結果をコールバック関数で返す形式なので，`promisify` で `await` を使える形に変換している．
- `randomBytes(16)` で，登録のたびに新しいランダムなソルトを作る．
- 保存する文字列には，アルゴリズム名・パラメータ・ソルト・ハッシュをまとめて入れている．照合するときにはこの文字列だけあれば同じ計算ができ，将来パラメータを強くしても，古いユーザのハッシュを照合できる．
- N=2^17 のscryptは128MBのメモリを使うが，Node.jsの既定の上限（32MB）を超えるため，`maxmem` で上限を256MBに広げている．

### 登録API（[`app/server.js`](app/server.js)）

```js
const sql = {
  findByName: db.prepare('SELECT * FROM users WHERE username = ?'),
  findById:   db.prepare('SELECT id, username, created_at FROM users WHERE id = ?'),
  insert:     db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)'),
};

const isValidUsername = (v) => typeof v === 'string' && /^[A-Za-z0-9_]{3,20}$/.test(v);
const isValidPassword = (v) => typeof v === 'string' && v.length >= 8 && v.length <= 128;

app.post('/api/register', async (req, res) => {
  const { username, password } = req.body ?? {};
  if (!isValidUsername(username)) {
    return res.status(400).json({ error: 'Bad Request', message: 'ユーザ名は半角英数字と_で3〜20文字にしてください' });
  }
  if (!isValidPassword(password)) {
    return res.status(400).json({ error: 'Bad Request', message: 'パスワードは8〜128文字にしてください' });
  }
  if (sql.findByName.get(username)) {
    return res.status(409).json({ error: 'Conflict', message: 'このユーザ名は既に使われています' });
  }
  const passwordHash = await hashPassword(password);
  try {
    const { lastInsertRowid } = sql.insert.run(username, passwordHash);
    res.status(201).json({ id: Number(lastInsertRowid), username });
  } catch (e) {
    // 同時に同じ名前で登録された場合も，DBの UNIQUE 制約で止まる
    if (String(e.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'Conflict', message: 'このユーザ名は既に使われています' });
    }
    throw e;
  }
});
```

- 既に存在するユーザ名の場合は，**409 Conflict**（リソースの状態と矛盾する）を返す．
- テーブルの `username` 列は `UNIQUE COLLATE NOCASE` にしてあり（[`app/db.js`](app/db.js)），`taro` と `TARO` のように大文字・小文字だけが違う名前も重複とみなす．先に `SELECT` で確認しているが，ほぼ同時に2つの登録が来た場合でも，最終的にDBの制約で止まるようにしている．
- レスポンスやDBにパスワードそのものは一切出てこない．

### 動作確認

証跡：[`63_register.txt`](../evidence/theme6/63_register.txt)

```
$ curl -sk -i -X POST https://localhost:3443/api/register -H 'Content-Type: application/json' -d '{"username":"taro","password":"correct-horse-42"}'
HTTP/1.1 201 Created
...
{"id":1,"username":"taro"}

$ curl -sk -i -X POST https://localhost:3443/api/register -H 'Content-Type: application/json' -d '{"username":"taro","password":"another-pass-99"}'
HTTP/1.1 409 Conflict
...
{"error":"Conflict","message":"このユーザ名は既に使われています"}

$ curl -sk -i -X POST https://localhost:3443/api/register -H 'Content-Type: application/json' -d '{"username":"TARO","password":"another-pass-99"}'
HTTP/1.1 409 Conflict
...
{"error":"Conflict","message":"このユーザ名は既に使われています"}

$ curl -sk -i -X POST https://localhost:3443/api/register -H 'Content-Type: application/json' -d '{"username":"jiro","password":"short"}'
HTTP/1.1 400 Bad Request
...
{"error":"Bad Request","message":"パスワードは8〜128文字にしてください"}
```

**DBに登録された内容**（`hanako` も同様に登録した）

```
$ sqlite3 -line data/auth.db 'SELECT * FROM users'
           id = 1
     username = taro
password_hash = scrypt$17$8$1$px16mAvi8hsKCDMuSK/HCw==$nh2Zv9BXbZhkx+Arae8VYC7EJsPL8kQph4ZU8iJZ6o/qvdJ021i28uzO/hhLClZ1lbhj+xKJl9+wNgN24A0P8w==
   created_at = 2026-12-11 02:10:39

           id = 2
     username = hanako
password_hash = scrypt$17$8$1$gog+ThTJ5RaLRDdIjIa4Gw==$67Qnen8zWn0xbx5AUblRu5NFpwfBFz0SqCcXjOja8cFNnu6+DWwCOyZzbQBxRBS0DDpAGFkwbTkJjXfb7FWxpQ==
   created_at = 2026-12-11 02:10:39
```

パスワード（`correct-horse-42` など）はどこにも保存されておらず，ソルト（`px16mA...`）もユーザごとに異なっている．

**画面からの登録**（ユーザ名 `jiro` を登録）

![ユーザ登録](../evidence/theme6/63_ui_register.png)

---

## 64. ログインAPI

### パスワードの照合（[`app/password.js`](app/password.js)）

```js
export async function verifyPassword(password, stored) {
  const [algo, logN, r, p, saltB64, hashB64] = stored.split('$');
  if (algo !== 'scrypt') return false;
  const expected = Buffer.from(hashB64, 'base64');
  // 保存時と同じソルト・同じパラメータで計算し直す
  const actual = await scryptAsync(password, Buffer.from(saltB64, 'base64'), expected.length,
    options(Number(logN), Number(r), Number(p)));
  // 一致するかを「常に同じ時間で」比べる
  return timingSafeEqual(actual, expected);
}
```

ハッシュは元に戻せないので，「保存してあるソルトで，入力されたパスワードをもう一度ハッシュ化し，結果が同じか」で照合する．比較には `===` ではなく `timingSafeEqual` を使っている．普通の比較は，最初に違う所が見つかった時点で終わるため，比較にかかる時間の差から正解に近づいていく攻撃（タイミング攻撃）の手がかりになりうる．`timingSafeEqual` は，どこが違っても同じ時間をかけて比べる．

### ログインAPI（[`app/server.js`](app/server.js)）

```js
// ユーザが存在しないときも同じだけ時間がかかるよう，照合用のダミーのハッシュを用意しておく
const DUMMY_HASH = await hashPassword('dummy-password-for-timing');

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body ?? {};
  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Bad Request', message: 'ユーザ名とパスワードを入力してください' });
  }
  const user = sql.findByName.get(username);
  const ok = await verifyPassword(password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !ok) {
    // 「ユーザがいない」と「パスワードが違う」を区別しない
    return res.status(401).json({ error: 'Unauthorized', message: 'ユーザ名またはパスワードが違います' });
  }
  await regenerate(req);          // 課題65
  req.session.userId = user.id;
  req.session.username = user.username;
  await saveSession(req);
  res.json({ message: 'ログインしました', user: { id: user.id, username: user.username } });
});
```

### 失敗時のメッセージを区別しない理由

「そのユーザ名は存在しません」と「パスワードが違います」を分けて返すと，攻撃者はログイン画面を使って，**どのユーザ名が登録されているか**を調べられてしまう（ユーザ名の列挙）．登録済みと分かったユーザ名に対してだけパスワードの総当たりや使い回しのパスワードを試せば，攻撃の効率が大きく上がる．また，「このサービスに登録している」こと自体が知られたくない情報である場合もある．

そのため，どちらの場合も同じステータスコード（401）・同じメッセージを返している．さらに，メッセージが同じでも**応答時間**に差があると見分けられてしまう（ユーザがいなければハッシュ計算を省いてすぐ返す，など）．そこで，ユーザが存在しないときもダミーのハッシュと照合して，同じくらいの時間をかけるようにした．

> ユーザ登録APIの409（課題63）では，そのユーザ名が使われていることが分かってしまう．これは登録画面では避けにくく，実際のサービスでは，登録をメールアドレスの確認つきにする，短時間に大量のリクエストを送れないよう制限する，などで対策する．

### 動作確認

証跡：[`64_login.txt`](../evidence/theme6/64_login.txt)

```
$ curl -sk -i -X POST https://localhost:3443/api/login -H 'Content-Type: application/json' -d '{"username":"taro","password":"correct-horse-42"}'
HTTP/1.1 200 OK
...
Set-Cookie: sid=s%3ADQTY9gO6F_7wcbNED9zkt2MaTwgbtSZK.BPZel...; Path=/; Expires=Thu, 10 Dec 2026 17:40:40 GMT; HttpOnly; Secure; SameSite=Lax

{"message":"ログインしました","user":{"id":1,"username":"taro"}}

$ curl -sk -i -X POST https://localhost:3443/api/login -H 'Content-Type: application/json' -d '{"username":"taro","password":"wrong-password"}'
HTTP/1.1 401 Unauthorized
...
{"error":"Unauthorized","message":"ユーザ名またはパスワードが違います"}

$ curl -sk -i -X POST https://localhost:3443/api/login -H 'Content-Type: application/json' -d '{"username":"nobody","password":"correct-horse-42"}'
HTTP/1.1 401 Unauthorized
...
{"error":"Unauthorized","message":"ユーザ名またはパスワードが違います"}
```

パスワード違い（`taro`）と存在しないユーザ（`nobody`）で，ステータスコードもメッセージもまったく同じになっている．応答時間も比べた（各3回）．

```
パスワード違い   401 0.188030s
存在しないユーザ 401 0.174099s
パスワード違い   401 0.181369s
存在しないユーザ 401 0.175519s
パスワード違い   401 0.170575s
存在しないユーザ 401 0.174001s
```

どちらも約0.17〜0.19秒で，時間からも見分けがつかない．

**画面でのログイン失敗**

![ログイン失敗](../evidence/theme6/64_ui_login_failed.png)

---

## 65. セッション管理

express-sessionをミドルウェアとして登録し，ログインに成功したらセッションにユーザIDを保存している．

```js
import session from 'express-session';

const SESSION_SECRET = process.env.SESSION_SECRET;
if (!SESSION_SECRET) {
  console.error('環境変数 SESSION_SECRET が設定されていません．.env.example を参考に .env を作成してください．');
  process.exit(1);
}

app.use(session({
  name: 'sid',                    // クッキー名（既定の connect.sid だとExpressを使っていることが分かるため変更）
  secret: SESSION_SECRET,         // セッションIDの署名に使う秘密鍵
  resave: false,                  // 内容が変わっていないセッションは保存し直さない
  saveUninitialized: false,       // ログインするまではセッション（クッキー）を作らない
  cookie: { /* 課題66 */ },
}));
```

- `secret` はセッションIDに署名するための秘密鍵．クッキーの値 `s%3A<ID>.<署名>` の後ろ半分が署名で，クッキーを書き換えられても署名が合わないので受け付けない．これがソースコードに書いてあると，GitHubで公開した時点で誰でも署名を作れてしまうので，環境変数から読み込んでいる．
- ログインすると `req.session.userId` にユーザIDを入れる．以降のリクエストでは，express-sessionがクッキーのセッションIDからセッションを探し，`req.session` に復元してくれる．

### ログイン時のセッションIDの再生成

```js
// express-session のコールバック形式の関数を，await で使えるようにする
const regenerate = (req) => new Promise((ok, ng) => req.session.regenerate((e) => (e ? ng(e) : ok())));
const saveSession = (req) => new Promise((ok, ng) => req.session.save((e) => (e ? ng(e) : ok())));

// ログインAPIの中（課題64）
await regenerate(req);          // ログイン前のセッションIDを捨てて，新しいIDを発行する
req.session.userId = user.id;
req.session.username = user.username;
await saveSession(req);
```

**セッション固定攻撃（Session Fixation）を防ぐため．** 攻撃者が，自分で用意したセッションID（例：`sid=attacker123`）を何らかの方法で被害者のブラウザに仕込み，被害者にそのままログインさせる攻撃である．ログインしてもセッションIDが変わらないと，`attacker123` が「被害者としてログイン済み」のIDになり，同じIDを知っている攻撃者もログイン状態を乗っ取れてしまう．

ログインに成功した瞬間に `req.session.regenerate()` でセッションIDを新しくすれば，ログイン前のIDはその時点で無効になり，攻撃者が知っているIDは使えなくなる．（権限が上がるタイミングで必ずIDを変える，というのが基本の対策．）

### 動作確認

証跡：[`65_session.txt`](../evidence/theme6/65_session.txt)．curlの `-c jar.txt -b jar.txt` は，受け取ったクッキーを `jar.txt` に保存し，次のリクエストで送る（ブラウザと同じ動きをさせる）オプション．

```
# ① ログイン前：セッションのクッキーが無いので，未ログイン扱い
$ curl -sk -i -c jar.txt -b jar.txt https://localhost:3443/api/me
HTTP/1.1 401 Unauthorized
{"error":"Unauthorized","message":"ログインが必要です"}

# ② ログイン：Set-Cookie でセッションID（sid）が発行される
$ curl -sk -i -c jar.txt -b jar.txt -X POST https://localhost:3443/api/login ...
HTTP/1.1 200 OK
Set-Cookie: sid=s%3AYwEiQbLlsAX8...; Path=/; Expires=...; HttpOnly; Secure; SameSite=Lax

# ③ 同じクッキーを付けてアクセス：ログイン状態が保たれている
$ curl -sk -c jar.txt -b jar.txt https://localhost:3443/api/me
{"id":1,"username":"taro","created_at":"2026-12-11 02:10:39"}

# ④ 同じクッキーのまま，もう一度ログイン：regenerate により新しいセッションIDに変わる
# jar.txt に保存されたセッションID（1回目）: s%3AYwEiQbLlsAX8SwrK2NF-…
# jar.txt に保存されたセッションID（2回目）: s%3ACkcm66TlT-9UijUMUzA9…
# 1回目と2回目は同じか → 違う

# ⑤ 古いセッションID（1回目）を手動で送ると，すでに無効になっている
$ curl -sk -i -H "Cookie: sid=<1回目のセッションID>" https://localhost:3443/api/me
HTTP/1.1 401 Unauthorized
{"error":"Unauthorized","message":"ログインが必要です"}

# ⑥ 新しいセッションID（2回目）ならログイン状態
$ curl -sk -H "Cookie: sid=<2回目のセッションID>" https://localhost:3443/api/me
{"id":1,"username":"taro","created_at":"2026-12-11 02:10:39"}
```

④⑤で，ログインのたびにセッションIDが新しくなり，古いIDが使えなくなっていることが確認できる．

**画面でのログイン後**（マイページは `/api/me` と `/api/members` からデータを取得して表示している）

![マイページ](../evidence/theme6/65_ui_mypage.png)

> セッションの保存先は，express-sessionの既定（サーバのメモリ）のままにしている．そのため，サーバを再起動するとログイン中のユーザは全員ログアウトされる．実際のサービスでは，RedisやDBなどにセッションを保存する．

---

## 66. クッキー属性の設定と確認

### 設定（[`app/server.js`](app/server.js)）

```js
app.use(session({
  // …（課題65）
  cookie: {
    httpOnly: true,               // JavaScript（document.cookie）から読めないようにする
    secure: true,                 // HTTPSの通信でだけ送る
    sameSite: 'lax',              // 他のサイトから送られるリクエストには原則付けない
    maxAge: 30 * 60 * 1000,       // 有効期限：30分
  },
}));
```

### 各属性が防ぐもの

| 属性 | 意味 | 防ぐもの |
|---|---|---|
| `HttpOnly` | ページのJavaScript（`document.cookie`）からクッキーを読み書きできない．HTTPの通信でだけ送られる | **XSS**で悪意のあるスクリプトを実行されても，セッションIDを盗み出されない |
| `Secure` | HTTPS（暗号化された通信）のときだけ送る | 暗号化されていないHTTP通信を**盗聴**されて，セッションIDが漏れること（公衆Wi-Fiなど） |
| `SameSite=Lax` | 他のサイトから発生したリクエストには，原則クッキーを付けない（他のサイトのリンクを踏んでページを開く「GETでの移動」だけは付ける） | **CSRF**：他のサイトに仕込まれたフォームなどから，ログイン中のユーザとして勝手にPOSTさせられること |

`SameSite` には `Strict`（他のサイトからのリンクで開いたときも付けない），`Lax`，`None`（常に付ける．`Secure` 必須）がある．`Strict` は安全だが，他のサイトのリンクから来たときにログインしていない状態で表示されてしまうので，使いやすさとのバランスで `Lax` にした．

### 確認

**サーバが送った `Set-Cookie` ヘッダー**（証跡：[`66_set_cookie.txt`](../evidence/theme6/66_set_cookie.txt)）

```
$ curl -sk -i -c jar.txt -X POST https://localhost:3443/api/login -H 'Content-Type: application/json' -d '{"username":"taro","password":"correct-horse-42"}'
HTTP/1.1 200 OK
...
Set-Cookie: sid=s%3A-U8-zRum6o-Azymj1z5r...; Path=/; Expires=Thu, 10 Dec 2026 17:41:18 GMT; HttpOnly; Secure; SameSite=Lax
```

`HttpOnly; Secure; SameSite=Lax` が付いている．`Expires` はログインした時刻の30分後になっている．

**ブラウザ（Chrome）が保存したクッキー**（証跡：[`66_cookie_browser.txt`](../evidence/theme6/66_cookie_browser.txt)）

画面からログインした後に，ChromeのDevTools Protocol（デベロッパーツールが内部で使っている仕組み）でクッキーを取得した．

```
{
  "name": "sid",
  "value": "s%3A_fG8eeukKH-U…（省略）",
  "domain": "localhost",
  "path": "/",
  "expires": "2026-12-10T17:41:53.852Z",
  "httpOnly": true,
  "secure": true,
  "sameSite": "Lax"
}

# ページのJavaScriptから document.cookie を読んだ結果（HttpOnly なので sid は見えない）
""
```

ブラウザ側でも3つの属性が有効になっており，ページのJavaScriptからは `sid` が見えない（`document.cookie` が空）ことも確認できた．

**DevToolsのApplicationタブでの確認**

Chromeで https://localhost:3443 を開いてログインし，デベロッパーツール（`⌥⌘I`）の「Application」タブ →「Storage」→「Cookies」→ `https://localhost:3443` を選ぶと，`sid` の行の「HttpOnly」「Secure」に ✓ が付き，「SameSite」が `Lax` になっていることが確認できる．

![DevToolsのApplicationタブ](../evidence/theme6/66_devtools_cookie.png)

`sid` の行の「HttpOnly」「Secure」に ✓ が付き，「SameSite」が `Lax` になっている．（`_streamlit_xsrf` と `ajs_anonymous_id` は，以前に同じ localhost で動かした別のアプリのクッキー．クッキーはポート番号ではなくホスト名ごとに管理されるため，一緒に表示されている．）

---

## 67. ログアウト処理

```js
const destroy = (req) => new Promise((ok, ng) => req.session.destroy((e) => (e ? ng(e) : ok())));

app.post('/api/logout', async (req, res) => {
  await destroy(req);             // サーバ側のセッション情報を削除する
  res.clearCookie('sid', { httpOnly: true, secure: true, sameSite: 'lax' });  // ブラウザのクッキーも消す
  res.json({ message: 'ログアウトしました' });
});
```

- `req.session.destroy()` で，**サーバ側**のセッションを削除する．これでセッションIDが残っていても，対応するデータが無いので未ログイン扱いになる．
- `res.clearCookie()` で，有効期限を過去にした `Set-Cookie` を送り，**ブラウザ側**のクッキーも消す．クッキーは名前と属性（`Path` など）が一致しないと消えないため，設定時と同じ属性を指定している．
- ログアウトは状態を変える操作なので，GETではなくPOSTにしている（GETだと，他のサイトに `<img src=".../api/logout">` を置かれるだけで勝手にログアウトさせられてしまう）．

### 動作確認

証跡：[`67_logout.txt`](../evidence/theme6/67_logout.txt)

```
# ログインして，マイページ用のAPIにアクセスできることを確認
$ curl -sk -i -c jar.txt -b jar.txt https://localhost:3443/api/me
HTTP/1.1 200 OK
{"id":1,"username":"taro","created_at":"2026-12-11 02:10:39"}

# ログアウト
$ curl -sk -i -c jar.txt -b jar.txt -X POST https://localhost:3443/api/logout
HTTP/1.1 200 OK
Set-Cookie: sid=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Lax
{"message":"ログアウトしました"}

# ログアウト後は，同じクッキーの入れ物（jar.txt）でアクセスしても401
$ curl -sk -i -c jar.txt -b jar.txt https://localhost:3443/api/me
HTTP/1.1 401 Unauthorized
{"error":"Unauthorized","message":"ログインが必要です"}

# ログアウト前のセッションIDを手動で送っても，サーバ側で破棄済みなので401
$ curl -sk -i -H "Cookie: sid=<ログアウト前のセッションID>" https://localhost:3443/api/me
HTTP/1.1 401 Unauthorized
{"error":"Unauthorized","message":"ログインが必要です"}
```

最後の確認が重要で，仮にブラウザのクッキーを消し忘れたり，ログアウト前にセッションIDを盗まれていたりしても，サーバ側でセッションを破棄しているので使えない．

**画面でのログアウト**（マイページの「ログアウト」を押すと，ログイン画面に戻る．このときブラウザに残っているクッキーは0個だった）

![ログアウト後](../evidence/theme6/67_ui_logout.png)

ログアウトした後にマイページ（`/mypage.html`）を開き直すと，データを取得する `/api/me` が401になり，ログインを求める表示になる（課題68）．

![ログアウト後のマイページ](../evidence/theme6/68_ui_mypage_unauth.png)

---

## 68. 認証が必要なAPI

```js
// ログインしていなければ401を返すミドルウェア
function requireAuth(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Unauthorized', message: 'ログインが必要です' });
  }
  next();
}

// ログインしているユーザだけが使えるAPI
app.get('/api/me', requireAuth, (req, res) => {
  res.json(sql.findById.get(req.session.userId));
});

app.get('/api/members', requireAuth, (req, res) => {
  res.json({ message: `${req.session.username} さん，会員限定のページへようこそ！` });
});
```

- ミドルウェアは `(req, res, next)` を受け取る関数で，`next()` を呼ぶと次の処理（ここではルートの本体）に進み，呼ばずにレスポンスを返すとそこで止まる．
- `app.get(パス, requireAuth, 本体)` のようにルートの間に挟むと，そのルートだけを保護できる．登録・ログインのAPIには付けていないので，ログインしていなくても使える．
- ログインしていなければ `req.session.userId` が無いので，**401 Unauthorized** とJSONのエラーメッセージを返す．
- `/api/me` は自分の情報を返すが，`password_hash` は返さないよう，SQLで `id, username, created_at` だけを選んでいる．

### 動作確認

証跡：[`68_require_auth.txt`](../evidence/theme6/68_require_auth.txt)

```
# 未ログイン
$ curl -sk -i https://localhost:3443/api/me
HTTP/1.1 401 Unauthorized
{"error":"Unauthorized","message":"ログインが必要です"}

$ curl -sk -i https://localhost:3443/api/members
HTTP/1.1 401 Unauthorized
{"error":"Unauthorized","message":"ログインが必要です"}

# ログイン後
$ curl -sk -i -c jar.txt -b jar.txt https://localhost:3443/api/me
HTTP/1.1 200 OK
{"id":1,"username":"taro","created_at":"2026-12-11 02:10:39"}

$ curl -sk -i -c jar.txt -b jar.txt https://localhost:3443/api/members
HTTP/1.1 200 OK
{"message":"taro さん，会員限定のページへようこそ！"}
```

画面での確認は，課題67の最後のスクリーンショットの通り．

---

## 69. CSRF・XSS対策

### CSRF（クロスサイトリクエストフォージェリ）

**仕組み：** ユーザがあるサービスにログインしたまま，攻撃者の用意した別のサイトを開くと，そのページに仕込まれたフォームやスクリプトが，ユーザのブラウザから本物のサービスへリクエストを送る．ブラウザはそのリクエストにもクッキー（セッションID）を自動で付けてしまうため，サービス側からは本人の操作に見え，退会・送金・パスワード変更などを勝手に実行されてしまう．

**主な対策：**

1. **クッキーの `SameSite` 属性**（`Lax` / `Strict`）：他のサイトから発生したPOSTなどにクッキーを付けさせない．
2. **CSRFトークン**：フォームにランダムなトークンを埋め込み，サーバでセッションに保存した値と一致するか確かめる．攻撃者のサイトはトークンを知ることができない．
3. **`Origin` / `Referer` ヘッダーの確認**：ブラウザは他のサイトから送ったリクエストに，送信元のサイトを `Origin` ヘッダーとして付ける．自分のサイト以外なら拒否する．
4. 状態を変える操作はGETにしない（課題67のログアウトをPOSTにしたのもこのため）．

### XSS（クロスサイトスクリプティング）

**仕組み：** ユーザが入力した文字列を，そのままHTMLとしてページに埋め込むと，`<script>...</script>` や `<img src=x onerror="...">` のような入力が，**そのサイトのスクリプトとして**他のユーザのブラウザで実行されてしまう．ページの書き換えや，偽のログインフォームの表示，ログイン中のユーザとしてのAPI呼び出しなどができてしまう．

**主な対策：**

1. **出力時のエスケープ**：画面に表示するときは，`<` を `&lt;` に変換するなど，HTMLとして解釈されないようにする．JavaScriptでは `innerHTML` ではなく **`textContent`** を使えば，文字列はただの文字として扱われる．
2. **クッキーの `HttpOnly` 属性**：XSSが起きても，スクリプトからセッションIDを読み出されないようにする（被害を小さくする）．
3. **Content-Security-Policy（CSP）ヘッダー**：ページで実行してよいスクリプトの読み込み元を制限し，埋め込まれた `<script>` やイベント属性（`onerror="..."`）を実行させない．

### このアプリでの対応

| 対策 | 防ぐもの | このアプリでの実装 |
|---|---|---|
| `SameSite=Lax`（課題66） | CSRF | 他のサイトから送られたPOSTには `sid` クッキーが付かず，未ログイン扱いになる |
| `Origin` ヘッダーの確認 | CSRF | GET以外のリクエストで，`Origin` が自分のサイトでなければ403（下のコード） |
| JSONでしか受け付けない | CSRF | APIは `express.json()` だけで読んでいる．他のサイトのHTMLフォームからはJSON形式のリクエストを送れない |
| `textContent` | XSS | 画面にユーザ名やメッセージを表示するときは，すべて `textContent` を使っている（[`public/login.js`](app/public/login.js)，[`public/mypage.js`](app/public/mypage.js)） |
| `HttpOnly`（課題66） | XSSの被害の拡大 | `document.cookie` から `sid` が見えない |
| CSP | XSS | `Content-Security-Policy: default-src 'self'` で，このサイト自身のファイル以外のスクリプトや，HTMLに直接書かれたスクリプトを実行させない |
| ユーザ名の文字種の制限 | XSS | ユーザ名は半角英数字と `_` だけにしており，`<` などは登録できない |

> 課題文では `textContent` を「テーマ3で扱った」となっているが，このリポジトリではテーマ3を未提出のため，テーマ5（[`theme5/app/public/app.js`](../theme5/app/public/app.js)）とこのテーマの画面で使っている．

```js
// CSRF対策：状態を変えるリクエストで，Originヘッダーが自サイト以外なら拒否する
app.use((req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('Origin');
  if (origin && origin !== `https://${req.get('Host')}`) {
    return res.status(403).json({ error: 'Forbidden', message: '他のサイトからのリクエストは受け付けません' });
  }
  next();
});

// XSS対策：このサイト自身から読み込んだスクリプト以外は実行させない
app.use((req, res, next) => {
  res.set('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'");
  next();
});
```

CSPの `frame-ancestors 'none'` は，他のサイトにこのページを `<iframe>` で埋め込ませない設定で，透明にしたページの上をクリックさせる攻撃（クリックジャッキング）を防ぐ．CSPを有効にしたため，画面のHTMLにはスクリプトやスタイルを直接書かず，すべて別ファイル（`login.js`，`style.css` など）にしている．

### 動作確認

証跡：[`69_csrf_xss.txt`](../evidence/theme6/69_csrf_xss.txt)

```
# 他のサイト（Origin: https://evil.example）からのPOSTは403
$ curl -sk -i -X POST https://localhost:3443/api/login -H 'Content-Type: application/json' -H 'Origin: https://evil.example' -d '{"username":"taro","password":"correct-horse-42"}'
HTTP/1.1 403 Forbidden
...
{"error":"Forbidden","message":"他のサイトからのリクエストは受け付けません"}

# 自分のサイト（Origin: https://localhost:3443）からのPOSTは通る
$ curl -sk -o /dev/null -w '%{http_code}\n' -X POST https://localhost:3443/api/login -H 'Content-Type: application/json' -H 'Origin: https://localhost:3443' -d '{"username":"taro","password":"correct-horse-42"}'
200

# すべての応答に Content-Security-Policy ヘッダーが付いている
$ curl -sk -I https://localhost:3443/ | grep -i -E '^(HTTP|content-security-policy)'
HTTP/1.1 200 OK
Content-Security-Policy: default-src 'self'; frame-ancestors 'none'
```

---

## 補足：学習用として省略していること

テーマ6の冒頭にもある通り，このアプリは学習用である．実際のサービスでは，次のような対策も必要になる（実サービスでは，OAuth／OpenID Connectによる外部ログインや認証サービスの利用を第一に検討する）．

- ログインの試行回数の制限（短時間に何度も失敗したら待たせる・ロックする）
- セッションの保存先をメモリからRedisやDBにする（再起動や複数サーバへの対応）
- 二要素認証，パスワードの再設定，メールアドレスの確認
- 正式な証明書（Let's Encryptなど）によるHTTPS
