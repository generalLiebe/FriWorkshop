# テーマ5：データベースとの連携

[← 概要](../README.md) ｜ [← テーマ4](../theme4/README.md)

課題50〜59の作業内容と証跡をまとめます．コマンドの生の出力とスクリーンショットは [`evidence/theme5/`](../evidence/theme5/) に保存しています．

- 実行環境：macOS，`sqlite3` 3.43.2（macOS標準），Node.js v22.17.1（組み込みの `node:sqlite`，SQLite 3.50.0），Express 5.3.0，curl 8.7.1，Chrome（ヘッドレスモード）（実行日：2026-12-04 JST）
- SQLの練習用（課題51〜56）
  - [`sql/`](sql/)：実行したSQLファイル
  - [`db/workshop.db`](db/workshop.db)：作成したDBファイル（ダミーデータのみ）
  - [`db/51_empty.db`](db/51_empty.db)：課題51で作った直後の空のDBファイル
- Webアプリ（課題56〜59）：[`app/`](app/)
  - [`list-tables.js`](app/list-tables.js)：課題56（Node.jsからDBに接続しテーブル一覧を表示）
  - [`db.js`](app/db.js)：アプリ用DBの接続とテーブル作成
  - [`server.js`](app/server.js)：課題57〜59のAPIとフォーム受付
  - [`public/`](app/public/)：課題58・59の画面（HTML／CSS／JS）
  - [`sqli-demo.js`](app/sqli-demo.js)：課題58のSQLインジェクションの実験
- アプリのDBファイル（`app/data/app.db`）は，フォームから入力された内容が入るため `.gitignore` に入れ，コミットしていない．初回起動時に自動で作成される．
- 名前・メールアドレスなどはすべて架空のダミーデータです．
- 証跡中の `Date` / `ETag` / `Connection` / `Keep-Alive` ヘッダーは省略しています．

| 課題 | 内容 | 状態 |
|---|---|---|
| 50 | データベースとは何か | ✅ |
| 51 | SQLiteでDBを作成 | ✅（ターミナル出力はテキストで保存） |
| 52 | CREATE TABLE | ✅ |
| 53 | INSERT・SELECT | ✅（同上） |
| 54 | UPDATE・DELETE，WHEREの付け忘れ | ✅（同上） |
| 55 | 複数条件・並べ替え・JOIN | ✅（同上） |
| 56 | Node.jsからDBに接続 | ✅（同上） |
| 57 | ExpressとDBの連携 | ✅ |
| 58 | フォームからDBに登録，SQLインジェクション | ✅ |
| 59 | 編集・削除 | ✅（APIと画面の両方） |

## 起動方法

```
$ cd theme5/app
$ npm install
$ npm start                 # http://localhost:3000 を開くとフォーム画面
$ npm run tables            # 課題56
$ npm run sqli              # 課題58の実験
```

`node:sqlite` はNode.js 22では「実験的機能」なので，実行のたびに `ExperimentalWarning` が表示される．動作には影響しないため，npmスクリプトでは `--disable-warning=ExperimentalWarning` を付けて表示を消している．

---

## 50. データベースとは何か

データベースは，大量のデータを整理して保存し，検索・追加・更新・削除を効率よく安全に行えるようにした仕組みである．中でも**RDBMS**（リレーショナルデータベース管理システム）は，データを行と列からなる**テーブル**で表し，テーブル同士をIDなどのキーで関連付けて扱う．操作には共通の言語である**SQL**を使う．主キー・NOT NULL・UNIQUE・外部キーなどの**制約**で不正なデータを防ぎ，**トランザクション**によって「全部成功するか，全部取り消すか」を保証する（ACID特性）．複数人が同時にアクセスしても矛盾しないよう制御されるため，Webサービスの会員情報，ECサイトの商品・注文，銀行の口座管理など幅広く使われている．代表例はMySQL，PostgreSQL，SQLiteで，SQLiteはサーバが不要で1つのファイルにDB全体が入るため，学習や小規模アプリ，スマホアプリに向いている．（約330字）

---

## 51. SQLiteでデータベースを作成

macOSには `sqlite3` コマンドが最初から入っていた（入っていない場合は `brew install sqlite`）．`sqlite3 ファイル名` だけでは中身が空のままだとファイルが作られないため，`VACUUM;` を実行して空のDBファイルを作った．

証跡：[`51_create_db.txt`](../evidence/theme5/51_create_db.txt)，作成したファイル：[`db/51_empty.db`](db/51_empty.db)

```
$ sqlite3 --version
3.43.2 2023-10-10 13:08:14 1b37c146ee9ebb7acd0160c0ab1fd11017a419fa8a3187386ed8cb32b709aapl (64-bit)

$ sqlite3 theme5/db/workshop.db 'VACUUM;'   # 空のDBファイルを作成
$ ls -l theme5/db/workshop.db
-rw-r--r--@ 4096 theme5/db/workshop.db
$ file theme5/db/workshop.db
theme5/db/workshop.db: SQLite 3.x database, last written using SQLite version 3043002, ...
$ sqlite3 theme5/db/workshop.db
sqlite> .tables
sqlite> （何も表示されない＝テーブルはまだ無い）
```

---

## 52. SQLでテーブルを作成

ユーザ情報を想定した `users` テーブルを作成した．[`sql/52_create_table.sql`](sql/52_create_table.sql)

```sql
CREATE TABLE users (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,          -- 自動採番される主キー
  name       TEXT    NOT NULL,                           -- 名前（必須）
  email      TEXT    NOT NULL UNIQUE,                    -- メールアドレス（必須・重複不可）
  age        INTEGER CHECK (age >= 0),                   -- 年齢（任意・0以上）
  created_at TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))  -- 登録日時（自動）
);
```

| カラム | 型 | 制約 | 理由 |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | 各行を一意に識別する．番号はDBが自動で振り，削除された番号も再利用しない |
| `name` | TEXT | NOT NULL | 名前の無いユーザは登録させない |
| `email` | TEXT | NOT NULL UNIQUE | ログインIDなどに使う想定なので，同じアドレスの二重登録を防ぐ |
| `age` | INTEGER | CHECK (age >= 0) | 未入力（NULL）は許すが，負の値は拒否する |
| `created_at` | TEXT | NOT NULL DEFAULT | 指定しなければ登録時刻が自動で入る（SQLiteには日時型が無いので文字列で持つ） |

証跡：[`52_create_table.txt`](../evidence/theme5/52_create_table.txt)

```
$ sqlite3 theme5/db/workshop.db '.tables'
users
$ sqlite3 theme5/db/workshop.db '.schema users'
CREATE TABLE users (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,          -- 自動採番される主キー
  name       TEXT    NOT NULL,                           -- 名前（必須）
  email      TEXT    NOT NULL UNIQUE,                    -- メールアドレス（必須・重複不可）
  age        INTEGER CHECK (age >= 0),                   -- 年齢（任意・0以上）
  created_at TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))  -- 登録日時（自動）
);
```

---

## 53. レコードの追加・検索

[`sql/53_insert_select.sql`](sql/53_insert_select.sql) を `sqlite3 -echo -cmd '.mode table' -cmd '.headers on' theme5/db/workshop.db < ファイル` で実行した（`-echo` で実行したSQL文も一緒に表示される）．

証跡：[`53_insert_select.txt`](../evidence/theme5/53_insert_select.txt)

```sql
INSERT INTO users (name, email, age) VALUES ('山田 太郎', 'taro@example.com', 21);
INSERT INTO users (name, email, age) VALUES          -- 複数行をまとめて追加
  ('佐藤 花子', 'hanako@example.com', 22),
  ('鈴木 一郎', 'ichiro@example.com', 20),
  ('高橋 美咲', 'misaki@example.com', 23),
  ('田中 健',   'ken@example.com',    21);

SELECT * FROM users;
```

| id | name | email | age | created_at |
|---|---|---|---|---|
| 1 | 山田 太郎 | taro@example.com | 21 | 2026-12-04 00:48:39 |
| 2 | 佐藤 花子 | hanako@example.com | 22 | 2026-12-04 00:48:39 |
| 3 | 鈴木 一郎 | ichiro@example.com | 20 | 2026-12-04 00:48:39 |
| 4 | 高橋 美咲 | misaki@example.com | 23 | 2026-12-04 00:48:39 |
| 5 | 田中 健 | ken@example.com | 21 | 2026-12-04 00:48:39 |

```sql
SELECT name, age FROM users WHERE age >= 22;        -- 条件で絞り込み
-- → 佐藤 花子 22 ／ 高橋 美咲 23
SELECT * FROM users WHERE name LIKE '%田%';          -- 部分一致（% は任意の文字列）
-- → 1 山田 太郎 ／ 5 田中 健
SELECT COUNT(*) AS 人数, AVG(age) AS 平均年齢 FROM users;  -- 集計
-- → 5 | 21.4
```

課題52で付けた制約も確認した．どちらもエラーになり，データは追加されない．

```
INSERT INTO users (name, email, age) VALUES ('重複 次郎', 'taro@example.com', 30);
Runtime error near line 15: UNIQUE constraint failed: users.email (19)
INSERT INTO users (email, age) VALUES ('noname@example.com', 30);
Runtime error near line 16: NOT NULL constraint failed: users.name (19)
```

---

## 54. レコードの更新・削除

[`sql/54_update_delete.sql`](sql/54_update_delete.sql)．`changes()` で直前のSQLが何件に影響したかを確認している．

証跡：[`54_update_delete.txt`](../evidence/theme5/54_update_delete.txt)

```sql
UPDATE users SET age = 22 WHERE id = 1;   -- 山田さんの年齢を21→22に
SELECT changes() AS 更新件数;              -- → 1
DELETE FROM users WHERE id = 5;           -- 田中さんを削除
SELECT changes() AS 削除件数;              -- → 1
SELECT * FROM users;
```

| id | name | email | age | created_at |
|---|---|---|---|---|
| 1 | 山田 太郎 | taro@example.com | **22** | 2026-12-04 00:48:39 |
| 2 | 佐藤 花子 | hanako@example.com | 22 | 2026-12-04 00:48:39 |
| 3 | 鈴木 一郎 | ichiro@example.com | 20 | 2026-12-04 00:48:39 |
| 4 | 高橋 美咲 | misaki@example.com | 23 | 2026-12-04 00:48:39 |

### WHERE句を付け忘れた場合

本当に消えると困るので，`BEGIN` でトランザクションを開始し，最後に `ROLLBACK` で取り消す形で試した．

```
BEGIN;
UPDATE users SET age = 0;          -- WHEREなし
SELECT changes() AS 更新件数;       -- → 4（全員）
SELECT id, name, age FROM users;
+----+-------+-----+
| id | name  | age |
+----+-------+-----+
| 1  | 山田 太郎 | 0   |
| 2  | 佐藤 花子 | 0   |
| 3  | 鈴木 一郎 | 0   |
| 4  | 高橋 美咲 | 0   |
+----+-------+-----+
DELETE FROM users;                 -- WHEREなし
SELECT changes() AS 削除件数;       -- → 4
SELECT COUNT(*) AS 残り件数 FROM users;   -- → 0（全件消えた）
ROLLBACK;
SELECT COUNT(*) AS 取り消し後の件数 FROM users;   -- → 4（元に戻った）
```

**注意点のまとめ**

- `UPDATE` / `DELETE` に `WHERE` を付け忘れると，**エラーにならずにテーブルの全行が対象になる**．確認のメッセージも出ない．
- SQLiteのコマンドラインは自動コミットなので，トランザクション外で実行すると**元に戻せない**（ゴミ箱も無い）．
- 対策：
  1. 先に同じ `WHERE` で `SELECT` して対象の行を確かめてから，`SELECT` を `UPDATE` / `DELETE` に書き換える．
  2. 大事な操作は `BEGIN;` 〜 `COMMIT;`（失敗したら `ROLLBACK;`）で囲み，`changes()` で件数を見てから確定する．
  3. 作業前にDBファイルをコピーしてバックアップを取る．
  4. 主キー（`WHERE id = ?`）で対象を1件に絞る．アプリでは課題59のように必ずIDを指定する作りにする．

---

## 55. 複数条件での検索・並べ替えと複数テーブルの結合

[`sql/55_where_order_join.sql`](sql/55_where_order_join.sql)

証跡：[`55_where_order_join.txt`](../evidence/theme5/55_where_order_join.txt)

### 複数条件と並べ替え

```sql
SELECT id, name, age FROM users
WHERE age >= 21 AND email LIKE '%@example.com'
ORDER BY age DESC, name ASC;     -- 年齢の高い順，同じ年齢なら名前順
```

| id | name | age |
|---|---|---|
| 4 | 高橋 美咲 | 23 |
| 2 | 佐藤 花子 | 22 |
| 1 | 山田 太郎 | 22 |

```sql
SELECT id, name, age FROM users
WHERE age = 20 OR name LIKE '高橋%'
ORDER BY id;
```

| id | name | age |
|---|---|---|
| 3 | 鈴木 一郎 | 20 |
| 4 | 高橋 美咲 | 23 |

### 2つ目のテーブル（投稿）とJOIN

1人のユーザが複数の投稿を持つ（1対多）関係にした．`user_id` は `users(id)` を参照する**外部キー**で，存在しないユーザへの投稿は拒否される（SQLiteでは `PRAGMA foreign_keys = ON;` が必要）．

```sql
CREATE TABLE posts (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,  -- 外部キー
  title      TEXT    NOT NULL,
  likes      INTEGER NOT NULL DEFAULT 0 CHECK (likes >= 0),
  created_at TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))
);
INSERT INTO posts (user_id, title, likes) VALUES
  (1, 'SQLを始めました', 3), (1, 'JOINがわかってきた', 8), (2, 'Expressでサーバを作った', 5),
  (3, '今日のゼミのメモ', 1), (2, 'CSS Gridが便利', 12);

INSERT INTO posts (user_id, title) VALUES (99, '幽霊の投稿');
-- Runtime error near line 29: FOREIGN KEY constraint failed (19)
```

**INNER JOIN**：投稿に投稿者名を付ける（いいね3以上，多い順）

```sql
SELECT p.id, u.name AS 投稿者, p.title, p.likes
FROM posts AS p
JOIN users AS u ON p.user_id = u.id
WHERE p.likes >= 3
ORDER BY p.likes DESC;
```

| id | 投稿者 | title | likes |
|---|---|---|---|
| 5 | 佐藤 花子 | CSS Gridが便利 | 12 |
| 2 | 山田 太郎 | JOINがわかってきた | 8 |
| 3 | 佐藤 花子 | Expressでサーバを作った | 5 |
| 1 | 山田 太郎 | SQLを始めました | 3 |

**LEFT JOIN＋GROUP BY**：投稿していないユーザも含めて集計

```sql
SELECT u.name, COUNT(p.id) AS 投稿数, COALESCE(SUM(p.likes), 0) AS いいね合計
FROM users AS u
LEFT JOIN posts AS p ON p.user_id = u.id
GROUP BY u.id
ORDER BY 投稿数 DESC, u.id;
```

| name | 投稿数 | いいね合計 |
|---|---|---|
| 山田 太郎 | 2 | 11 |
| 佐藤 花子 | 2 | 17 |
| 鈴木 一郎 | 1 | 1 |
| 高橋 美咲 | 0 | 0 |

INNER JOINでは相手が見つからない行（投稿の無い高橋さん）は結果から消えるが，LEFT JOINでは左側（`users`）の行がすべて残り，相手側の列は `NULL` になる．そのため `COUNT(p.id)` は0になり，`SUM` の `NULL` は `COALESCE` で0に置き換えている．

---

## 56. Node.jsからデータベースに接続

Node.js組み込みの `node:sqlite`（追加インストール不要）を使い，課題51〜55で作った `workshop.db` に接続した．テーブル名は `sqlite_master`（DBのスキーマ情報が入った特別なテーブル）から取得している．

[`app/list-tables.js`](app/list-tables.js)

```js
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { relative } from 'node:path';

const dbPath = process.argv[2] ?? fileURLToPath(new URL('../db/workshop.db', import.meta.url));
const db = new DatabaseSync(dbPath, { readOnly: true });

console.log(`接続しました: ${relative(process.cwd(), dbPath)}`);
console.log(`SQLiteのバージョン: ${db.prepare('SELECT sqlite_version() AS v').get().v}`);

const tables = db
  .prepare(`SELECT name FROM sqlite_master
            WHERE type = 'table' AND name NOT LIKE 'sqlite_%'
            ORDER BY name`)
  .all();

console.log('\nテーブル一覧:');
for (const { name } of tables) {
  const { count } = db.prepare(`SELECT COUNT(*) AS count FROM "${name}"`).get();
  const columns = db.prepare(`PRAGMA table_info("${name}")`).all().map((c) => c.name);
  console.log(`- ${name}（${count}件）: ${columns.join(', ')}`);
}

db.close();
```

- `sqlite_sequence` はAUTOINCREMENTの番号を管理するためにSQLiteが自動で作る内部テーブルなので，`NOT LIKE 'sqlite_%'` で除外した．
- 読むだけなので `readOnly: true` で開いている．
- Node.jsのSQLite（3.50.0）は，ライブラリに同梱されたものでmacOSの `sqlite3` コマンド（3.43.2）とバージョンが異なるが，同じファイルを読める．

証跡：[`56_list_tables.txt`](../evidence/theme5/56_list_tables.txt)

```
$ npm run tables
接続しました: ../db/workshop.db
SQLiteのバージョン: 3.50.0

テーブル一覧:
- posts（5件）: id, user_id, title, likes, created_at
- users（4件）: id, name, email, age, created_at
```

---

## 57. Webサーバとデータベースの連携

テーマ4の `/api/items` を，メモリ上の配列ではなくSQLiteで管理するように書き換えた．APIのURL・メソッド・ステータスコードはテーマ4と同じままで，データの置き場所だけを変えている．あわせて，メモ（`note`）と作成・更新日時（`created_at` / `updated_at`）の列を追加した．

配列はサーバのプロセスのメモリ上にあるだけなので，サーバを再起動するとデータが消えてしまう．データベースに保存すれば，データはファイル（`app/data/app.db`）に残るため，再起動しても消えない．

### 全体の流れ

`GET /api/items` を受け取ってから，JSONを返すまでの流れは次の通り．

```
クライアント（curl・ブラウザ）
   │ ① GET /api/items
   ▼
Express（server.js）
   │ ② ルーティングで app.get('/api/items', ...) の関数が呼ばれる
   │ ③ 準備済みのSQL「SELECT * FROM items ORDER BY id」を実行
   ▼
node:sqlite（DatabaseSync）
   │ ④ DBファイル data/app.db を読み，行を取り出す
   ▼
Express
   │ ⑤ 行の配列 [{id:1, name:'りんご', ...}, ...] を res.json() でJSONに変換
   ▼
クライアント
     ⑥ 200 OK と JSON を受け取る
```

### ファイルの役割分担

| ファイル | 役割 |
|---|---|
| [`app/db.js`](app/db.js) | DBファイルを開き，テーブルが無ければ作り，空なら初期データを入れる．開いたDB（`db`）を他のファイルに渡す |
| [`app/server.js`](app/server.js) | Expressのサーバ本体．`db.js` から `db` を受け取り，SQLを実行してレスポンスを返す |

以下，それぞれのコードを上から順に，少しずつ区切って説明する．（「〇行目」は各ファイルの行番号．）

---

### [`app/db.js`](app/db.js)：DBの接続とテーブル作成

#### 2〜4行目：必要な機能の読み込み

```js
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
```

- **2行目** `import { DatabaseSync } from 'node:sqlite';`
  Node.jsに最初から入っているSQLite用のモジュール `node:sqlite` から，`DatabaseSync` という部品（クラス）を読み込む．これを使ってDBファイルを開く．`node:` で始まる名前は「Node.js組み込みのモジュール」という意味で，`npm install` は不要．
- **3行目** `import { mkdirSync } from 'node:fs';`
  ファイル操作用のモジュール `node:fs` から，フォルダを作る関数 `mkdirSync` を読み込む．
- **4行目** `import { fileURLToPath } from 'node:url';`
  `file:///Users/...` のような「URL形式の場所」を，`/Users/...` のような「普通のパス」に変換する関数を読み込む．6行目で使う．

#### 6〜7行目：DBファイルを置くフォルダの準備

```js
const dataDir = fileURLToPath(new URL('./data/', import.meta.url));
mkdirSync(dataDir, { recursive: true });
```

- **6行目** `const dataDir = fileURLToPath(new URL('./data/', import.meta.url));`
  `db.js` と同じフォルダにある `data/` フォルダの場所を求めて，`dataDir` に入れる．内側から順に読むと次のようになる．
  1. `import.meta.url`：このファイル（`db.js`）自身の場所．例：`file:///Users/.../theme5/app/db.js`
  2. `new URL('./data/', import.meta.url)`：そこから見た `./data/` の場所．例：`file:///Users/.../theme5/app/data/`
  3. `fileURLToPath(...)`：それを普通のパスに変換する．例：`/Users/.../theme5/app/data/`

  単に `'./data/'` と書くと，「コマンドを実行したフォルダ」から見た場所になってしまう．この書き方にしておけば，どのフォルダから `node` を実行しても，必ず `db.js` の隣の `data/` を指す．
- **7行目** `mkdirSync(dataDir, { recursive: true });`
  `data/` フォルダを作る．`recursive: true` を付けると，すでにフォルダがある場合もエラーにならない（何もしない）．SQLiteはDBファイルを自動で作ってくれるが，フォルダまでは作らないため，先に用意しておく．

#### 10〜11行目：DBファイルを開く

```js
export const dbPath = process.env.DB_PATH ?? `${dataDir}app.db`;
export const db = new DatabaseSync(dbPath);
```

- **10行目** `` export const dbPath = process.env.DB_PATH ?? `${dataDir}app.db`; ``
  使うDBファイルの場所を決める．
  - `process.env.DB_PATH`：環境変数 `DB_PATH` の値．`DB_PATH=test.db npm start` のように起動すると，別のDBファイルを使える．
  - `??`：左側が「値なし」（`undefined` または `null`）のときだけ右側を使う演算子．環境変数を指定しなければ，右側の `data/app.db` が使われる．
  - `` `${dataDir}app.db` ``：テンプレート文字列．`${...}` の部分に変数の値が埋め込まれ，`/Users/.../theme5/app/data/app.db` になる．
  - `export`：この変数を他のファイルから `import` できるようにする．
- **11行目** `export const db = new DatabaseSync(dbPath);`
  DBファイルを開き，その「接続」を `db` に入れる．ファイルが無ければ空のDBファイルが新しく作られる（課題51で `sqlite3` コマンドを使ったのと同じこと）．以降は，この `db` を通してSQLを実行する．`export` しているので，`server.js` からも同じ `db` を使える．

#### 13〜22行目：テーブルの作成

```js
db.exec(`
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS items (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT    NOT NULL CHECK (length(trim(name)) > 0),
    note       TEXT    NOT NULL DEFAULT '',
    created_at TEXT    NOT NULL DEFAULT (datetime('now', 'localtime')),
    updated_at TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))
  );
`);
```

- **13行目** `` db.exec(` ... `); ``
  `` ` `` で囲んだ中のSQLをそのまま実行する．`exec` は「結果を受け取らなくてよいSQL」（テーブル作成など）を実行するためのメソッドで，`;` で区切った複数の文をまとめて実行できる．`` ` ``（バッククォート）で囲むと，文字列を複数行にわたって書ける．
- **14行目** `PRAGMA foreign_keys = ON;`
  `PRAGMA` はSQLite独自の設定用の命令．外部キー制約（課題55の `posts.user_id` のような，他のテーブルを参照する列のチェック）を有効にする．SQLiteでは初期状態で無効になっており，DBを開くたびに設定する必要がある．今の `items` テーブルには外部キーが無いので効果はないが，テーブルを増やしたときのために入れている．
- **15行目** `CREATE TABLE IF NOT EXISTS items (`
  `items` という名前のテーブルを作る．`IF NOT EXISTS` は「まだ無いときだけ作る」という意味．サーバは何度も起動するので，これが無いと2回目の起動時に「テーブルはすでにある」というエラーで止まってしまう．
- **16行目** `id INTEGER PRIMARY KEY AUTOINCREMENT,`
  整数のID列．`PRIMARY KEY`（主キー）なので，各行を区別する番号になる．`AUTOINCREMENT` により，追加するたびにDBが1, 2, 3, ...と自動で番号を振る．削除された番号は再利用されない．
- **17行目** `name TEXT NOT NULL CHECK (length(trim(name)) > 0),`
  名前の列（文字列）．`NOT NULL` で空（値なし）を禁止する．`CHECK (...)` は「この条件を満たさないデータは入れない」という制約で，`trim(name)` で前後の空白を取り除いた後の文字数 `length(...)` が0より大きい，つまり空白だけの名前を拒否する．`server.js` でも入力チェックはしているが，プログラムにミスがあってもおかしなデータが入らないよう，DB側にも最後の守りを置いている．
- **18行目** `note TEXT NOT NULL DEFAULT '',`
  メモの列．`DEFAULT ''` により，追加時に値を指定しなければ空文字になる．
- **19〜20行目** `created_at` / `updated_at ... DEFAULT (datetime('now', 'localtime'))`
  作成日時と更新日時の列．`datetime('now', 'localtime')` はSQLiteの関数で，現在の日時を日本時間で `2026-12-04 00:50:18` の形の文字列にする．指定しなければ，追加した瞬間の日時が自動で入る．（SQLiteには日時専用の型が無いので，`TEXT` で持つ．`DEFAULT` に関数を書くときは `( )` で囲む決まりがある．）

#### 25〜29行目：初期データの投入（初回だけ）

```js
const { count } = db.prepare('SELECT COUNT(*) AS count FROM items').get();
if (count === 0) {
  const insert = db.prepare('INSERT INTO items (name) VALUES (?)');
  for (const name of ['りんご', 'バナナ', 'みかん']) insert.run(name);
}
```

- **25行目** `const { count } = db.prepare('SELECT COUNT(*) AS count FROM items').get();`
  `items` テーブルの行数を数える．
  - `SELECT COUNT(*) AS count FROM items`：行数を数え，その結果に `count` という名前を付けるSQL．
  - `db.prepare(SQL)`：SQLを実行できる状態に準備する（後の②で詳しく説明）．
  - `.get()`：準備したSQLを実行し，結果の最初の1行を返す．ここでは `{ count: 3 }` のようなオブジェクトになる．
  - `const { count } = ...`：分割代入．オブジェクトの `count` の値だけを取り出して，変数 `count` に入れる．
- **26行目** `if (count === 0) {`
  行数が0，つまりテーブルを作ったばかりで中身が空のときだけ，中の処理を行う．毎回データを入れると，再起動のたびに同じデータが増えてしまうため．
- **27行目** `const insert = db.prepare('INSERT INTO items (name) VALUES (?)');`
  1行追加するSQLを準備する．`?` は「後から値を入れる場所」（プレースホルダ）．
- **28行目** `for (const name of ['りんご', 'バナナ', 'みかん']) insert.run(name);`
  配列の要素を1つずつ `name` に入れて繰り返す．`insert.run(name)` で `?` に `name` を入れてSQLを実行する．つまり `INSERT INTO items (name) VALUES ('りんご')` などが3回実行される．`note` と日時は書いていないので，18〜20行目の `DEFAULT` の値が入る．

---

### [`app/server.js`](app/server.js)：サーバ本体（課題57に関係する部分）

#### 2〜6行目：読み込みとアプリの作成

```js
import express from 'express';
import { db, dbPath } from './db.js';

const app = express();
const PORT = process.env.PORT ?? 3000;
```

- **2行目** `import express from 'express';`
  `npm install` したExpressを読み込む．
- **3行目** `import { db, dbPath } from './db.js';`
  `db.js` で `export` した `db`（DBへの接続）と `dbPath`（DBファイルの場所）を受け取る．`import` した時点で `db.js` の中身が上から実行されるので，この行が終わった時点で「DBを開く → テーブルを作る → 初期データを入れる」まで済んでいる．
- **5行目** `const app = express();`
  Expressのアプリ本体を作る．以降，`app.get(...)` などでURLごとの処理を登録していく．
- **6行目** `const PORT = process.env.PORT ?? 3000;`
  待ち受けるポート番号．環境変数 `PORT` があればそれを，無ければ3000を使う．

#### 8〜10行目：ミドルウェアの登録

```js
app.use(express.json());                          // JSONボディ（API用）
app.use(express.urlencoded({ extended: false })); // フォームのボディ（name=...&note=...）
app.use(express.static(new URL('./public/', import.meta.url).pathname)); // フォーム画面
```

`app.use(...)` は，すべてのリクエストに対して，ルートの処理より先に実行される処理（ミドルウェア）を登録する．

- **8行目** `express.json()`：JSON形式で送られたボディを読み取り，`req.body` に入れる（テーマ4の課題43と同じ）．課題57のGETでは使わないが，追加・更新（課題58・59）で使う．
- **9行目** `express.urlencoded(...)`：HTMLフォームから送られた `name=...&note=...` 形式のボディを読み取り，`req.body` に入れる（課題58で使う）．
- **10行目** `express.static(...)`：`public/` フォルダの中のファイル（HTML・CSS・JS）を，そのままブラウザに返す．`http://localhost:3000/` を開くとフォーム画面（`public/index.html`）が表示されるのはこのため．フォルダの場所は `db.js` の6行目と同じ考え方で求めている（`.pathname` でURLからパスの部分を取り出している）．

#### 13〜20行目：SQLの準備

```js
const sql = {
  all:    db.prepare('SELECT * FROM items ORDER BY id'),
  get:    db.prepare('SELECT * FROM items WHERE id = ?'),
  insert: db.prepare('INSERT INTO items (name, note) VALUES (?, ?)'),
  update: db.prepare(`UPDATE items SET name = ?, note = ?, updated_at = datetime('now', 'localtime')
                      WHERE id = ?`),
  remove: db.prepare('DELETE FROM items WHERE id = ?'),
};
```

- **13行目** `const sql = {`
  このアプリで使うSQLをまとめて入れておくオブジェクトを作る．`sql.all`，`sql.get` のように名前で取り出せるようにしている．
- **14行目** `all: db.prepare('SELECT * FROM items ORDER BY id'),`
  「`items` テーブルの全列（`*`）を，`id` の小さい順（`ORDER BY id`）にすべて取り出す」SQL．**一覧取得（課題57）で使う．**
- **15行目** `get: db.prepare('SELECT * FROM items WHERE id = ?'),`
  「`id` が `?` に一致する行を取り出す」SQL．**1件取得（課題57）で使う．**
- **16行目** `insert: ...`：1行追加するSQL（課題58で使う）．
- **17〜18行目** `update: ...`：指定した `id` の行の `name`・`note` を書き換え，`updated_at` を現在日時にするSQL（課題59で使う）．
- **19行目** `remove: ...`：指定した `id` の行を削除するSQL（課題59で使う）．

`db.prepare(SQL)` は，SQL文を解析して，いつでも実行できる状態にしたもの（**プリペアドステートメント**）を返す．サーバ起動時に1回だけ準備しておき，リクエストが来るたびにそれを使い回すことで，毎回SQLを解析し直す手間が省ける．また，`?` の部分には実行時に値を渡すので，入力値がSQLの一部として解釈されることがない（課題58のSQLインジェクション対策）．

準備したSQLは，次の3つのメソッドで実行する．

| メソッド | 使う場面 | 戻り値 |
|---|---|---|
| `.all(値...)` | 複数行を取り出すとき | 行の配列（0件なら `[]`） |
| `.get(値...)` | 1行だけ取り出すとき | 最初の1行（無ければ `undefined`） |
| `.run(値...)` | 追加・更新・削除のとき | `{ changes: 変更した行数, lastInsertRowid: 追加した行のID }` |

`( )` に渡した値は，SQLの `?` に前から順に入る．

#### 25行目：IDを数値に変換する関数

```js
const toId = (v) => (/^\d+$/.test(v) ? Number(v) : null);
```

- **25行目** URLから受け取ったIDを数値に変換する関数 `toId` を定義する．
  - `(v) => (...)`：アロー関数．引数 `v` を受け取り，`( )` の中の値を返す．
  - `/^\d+$/`：正規表現．`^` は先頭，`\d+` は「数字が1文字以上」，`$` は末尾を表し，全体で「数字だけでできている文字列」に一致する．
  - `.test(v)`：`v` がその正規表現に一致すれば `true`，しなければ `false`．
  - `条件 ? A : B`：条件が `true` なら `A`，`false` なら `B`（三項演算子）．
  - `Number(v)`：文字列を数値に変換する．`"2"` → `2`．

  URLのパスパラメータ（`req.params.id`）は必ず文字列で届くため，数値に変換してからDBの検索に使う．`"abc"` や `"-1"`，`"2.5"` のような数字だけでない値は `null` にして，後で「見つからない」として扱う．

#### 27〜28行目：404を返す関数

```js
const notFound = (res, id) =>
  res.status(404).json({ error: 'Not Found', message: `id=${id} のアイテムは存在しません` });
```

- **27〜28行目** 指定したIDのアイテムが無かったときに，404のレスポンスを返す関数．`res.status(404)` でステータスコードを404にし，続けて `.json({...})` でエラーの内容をJSONで返す．1件取得・更新・削除の3か所で同じ処理が必要なので，関数にまとめている．

#### 32〜34行目：一覧を返すAPI（`GET /api/items`）

```js
app.get('/api/items', (req, res) => {
  res.json(sql.all.all());
});
```

- **32行目** `app.get('/api/items', (req, res) => {`
  「`/api/items` に GET リクエストが来たら，この関数を実行する」という登録（ルーティング）．`req` にはリクエストの情報が，`res` にはレスポンスを返すための機能が入っている．
- **33行目** `res.json(sql.all.all());`
  - `sql.all`：14行目で準備した「全件を取り出すSQL」．
  - `.all()`：それを実行して，全行を配列で受け取るメソッド．
    （1つ目の `all` は自分で付けた名前，2つ目の `all()` は `node:sqlite` のメソッドで，たまたま同じ名前になっている．）
  - `res.json(配列)`：配列をJSONの文字列に変換し，`Content-Type: application/json` を付けて，ステータス200で返す．

  DBから取り出した1行は，**列名をキーにしたオブジェクト**になる．たとえば id=2 の行は次のようになる．

  ```js
  { id: 2, name: 'バナナ', note: '', created_at: '2026-12-04 00:50:18', updated_at: '2026-12-04 00:50:18' }
  ```

  SQLiteの `INTEGER` はJavaScriptの数値に，`TEXT` は文字列になるので，そのまま `res.json()` に渡すだけでJSONにできる．
- **34行目** `});`：32行目の関数と `app.get(` の閉じかっこ．

#### 37〜42行目：1件を返すAPI（`GET /api/items/:id`）

```js
app.get('/api/items/:id', (req, res) => {
  const id = toId(req.params.id);
  const item = id && sql.get.get(id);
  if (!item) return notFound(res, req.params.id);
  res.json(item);
});
```

- **37行目** `app.get('/api/items/:id', (req, res) => {`
  `/api/items/2` のようなURLへのGETを受け付ける．`:id` の部分は**パスパラメータ**で，実際のURLの `2` が `req.params.id` に入る．
- **38行目** `const id = toId(req.params.id);`
  25行目の関数で，文字列 `"2"` を数値 `2` に変換する．数字でなければ `null` になる．
- **39行目** `const item = id && sql.get.get(id);`
  `&&` は「左側が `null` などの“偽”の値なら，右側を実行せずに左側の値を返す」演算子．
  - `id` が `null`（数字でないIDだった）→ DBは検索せず，`item` は `null`．
  - `id` が数値 → `sql.get.get(id)` を実行する．15行目のSQLの `?` に `id` が入り，`SELECT * FROM items WHERE id = 2` が実行される．見つかればその行のオブジェクト，見つからなければ `undefined` が `item` に入る．
  （ここでも1つ目の `get` は自分で付けた名前，2つ目の `get()` は `node:sqlite` のメソッド．）
- **40行目** `if (!item) return notFound(res, req.params.id);`
  `item` が `null` か `undefined`，つまりアイテムが無ければ，27行目の関数で404を返す．`return` で関数を終えるので，41行目は実行されない．
- **41行目** `res.json(item);`
  見つかった1行をJSONで返す（ステータス200）．

#### 最後の行：サーバの起動

```js
app.listen(PORT, () => {
  console.log(`DB: ${dbPath}`);
  console.log(`Server listening on http://localhost:${PORT}`);
});
```

- `app.listen(PORT, ...)`：指定したポートでリクエストの待ち受けを始める．待ち受けが始まると，2つ目の引数の関数が呼ばれる．
- `console.log(...)`：ターミナルに，使っているDBファイルの場所と，アクセスするURLを表示する．

### 補足：`DatabaseSync` は「同期」で動く

`node:sqlite` の `DatabaseSync` は，名前の通り**同期的**に動く．つまり，SQLを実行すると結果が返ってくるまで次の行に進まない．そのため `await` を書かなくても，33行目の `sql.all.all()` のように普通の関数と同じ感覚で結果を受け取れる．

書き方が簡単な反面，SQLの実行中はサーバが他のリクエストを処理できない．今回のような小さなアプリでは問題にならないが，大量のアクセスがあるサービスでは，非同期で動くライブラリや，MySQL・PostgreSQLなどのDBサーバを使うのが一般的である．

### 動作確認

証跡：[`57_api_items.txt`](../evidence/theme5/57_api_items.txt)

```
$ curl -i http://localhost:3000/api/items
HTTP/1.1 200 OK
X-Powered-By: Express
Content-Type: application/json; charset=utf-8
Content-Length: 325

[{"id":1,"name":"りんご","note":"","created_at":"2026-12-04 00:50:18","updated_at":"2026-12-04 00:50:18"},{"id":2,"name":"バナナ","note":"","created_at":"2026-12-04 00:50:18","updated_at":"2026-12-04 00:50:18"},{"id":3,"name":"みかん","note":"","created_at":"2026-12-04 00:50:18","updated_at":"2026-12-04 00:50:18"}]

$ curl -s http://localhost:3000/api/items/2
{"id":2,"name":"バナナ","note":"","created_at":"2026-12-04 00:50:18","updated_at":"2026-12-04 00:50:18"}

$ sqlite3 -header -column data/app.db 'SELECT id, name FROM items'
id  name
--  ----
1   りんご
2   バナナ
3   みかん
```

確認できたこと：

1. `GET /api/items` で，DBに入っている3件がJSONの配列として返ってきた（`Content-Type: application/json`）．
2. `GET /api/items/2` で，id=2の1件だけが返ってきた．
3. `sqlite3` コマンドでDBファイルを直接見た結果と，APIの結果が一致した．つまり，APIは本当にDBの中身を返している．
4. サーバを再起動した後も，追加・更新したデータが残っていた（課題59の証跡 [`59_update_delete.txt`](../evidence/theme5/59_update_delete.txt) の末尾）．

---

## 58. Webフォームからの入力データをデータベースに登録

### 仕組み

```
ブラウザ（public/index.html の <form action="/items" method="post">）
   │  POST /items   Content-Type: application/x-www-form-urlencoded
   │  name=%E3%81%B6%E3%81%A9%E3%81%86&note=...
   ▼
Express：express.urlencoded() が req.body = { name, note } に変換
   │  入力チェック → INSERT INTO items (name, note) VALUES (?, ?)
   ▼
303 See Other（Location: /?added=4）→ ブラウザが一覧画面を開き直す
   │
   ▼
public/app.js が GET /api/items で一覧を取得し，追加した行を黄色で表示
```

登録後にリダイレクトしているのは，そのままの画面で再読み込みすると同じPOSTがもう一度送られ二重登録になるのを防ぐため（Post/Redirect/Getパターン）．

**サーバ**（[`app/server.js`](app/server.js)）

```js
app.use(express.urlencoded({ extended: false })); // フォームのボディ（name=...&note=...）
app.use(express.static(new URL('./public/', import.meta.url).pathname)); // フォーム画面

app.post('/items', (req, res) => {
  const { name, note = '' } = req.body ?? {};
  if (!isValidName(name) || !isValidNote(note)) {
    return res.redirect(303, '/?error=' + encodeURIComponent('名前は1〜50文字，メモは200文字以内で入力してください'));
  }
  const { lastInsertRowid } = sql.insert.run(name.trim(), note);   // プレースホルダ（?）に値を渡す
  res.redirect(303, `/?added=${lastInsertRowid}`);
});
```

**フロントエンド**（[`app/public/index.html`](app/public/index.html)・[`app/public/app.js`](app/public/app.js)）

```html
<form action="/items" method="post" class="add-form">
  <label><span>名前 <span class="req">必須</span></span>
    <input type="text" name="name" required maxlength="50" placeholder="例：ぶどう">
  </label>
  <label><span>メモ</span>
    <input type="text" name="note" maxlength="200" placeholder="例：山梨県産">
  </label>
  <button type="submit">登録する</button>
</form>
```

一覧の表示では，DBから取り出した文字列を `innerHTML` ではなく `textContent` で画面に入れている．こうすると `<script>` などを登録されてもHTMLとして実行されない（XSS対策）．

### 入力→登録→確認

スクリーンショットはChrome（ヘッドレスモード）をDevTools Protocolで操作して撮影した．

**① 入力**（フォームに「ぶどう」「山梨県産」を入力）

![フォームに入力した状態](../evidence/theme5/58_1_input.png)

**② 登録**（「登録する」を押すと登録され，一覧に戻る．追加した行が黄色で表示される）

![登録後の一覧](../evidence/theme5/58_2_registered.png)

**③ 確認**（curlでフォームと同じ形式のPOSTを送り，DBの中身を直接確認）

証跡：[`58_form_post.txt`](../evidence/theme5/58_form_post.txt)

```
$ curl -i http://localhost:3000/items -d 'name=ぶどう' -d 'note=山梨県産'
HTTP/1.1 303 See Other
X-Powered-By: Express
Location: /?added=4
Vary: Accept
Content-Type: text/plain; charset=utf-8
Content-Length: 35

See Other. Redirecting to /?added=4

$ curl -i http://localhost:3000/items -d 'name=   ' -d 'note=空の名前'
HTTP/1.1 303 See Other
Location: /?error=%E5%90%8D%E5%89%8D%E3%81%AF1%E3%80%9C50...   # 空白だけの名前はエラーとして一覧に戻す
...

$ curl -i http://localhost:3000/items --data-urlencode "name=x'); DROP TABLE items; --"
HTTP/1.1 303 See Other
Location: /?added=5
...

$ sqlite3 -header -column data/app.db 'SELECT id, name, note FROM items'
id  name                       note
--  -------------------------  ----
1   りんご
2   バナナ
3   みかん
4   ぶどう                        山梨県産
5   x'); DROP TABLE items; --
```

3つ目は，SQLを壊そうとする文字列を名前として送ったもの．プレースホルダを使っているので**ただの文字列としてそのまま保存され**，テーブルは消えていない．

### SQLインジェクションについて

**SQLインジェクション**とは，ユーザの入力をそのまま文字列連結してSQLを組み立てたときに，入力に含まれる `'` や `--` によってSQLの構造そのものが書き換えられてしまう攻撃である．ログインの突破，他人の情報の閲覧，データの改ざん・削除などにつながる．

[`app/sqli-demo.js`](app/sqli-demo.js) で，ログイン処理を想定して実験した（メモリ上の使い捨てDBで実行）．

```js
// ✗ 危険：入力を文字列連結
const query = `SELECT id, name FROM users WHERE name = '${name}' AND password = '${password}'`;
db.prepare(query).all();

// ✓ 安全：プレースホルダ（?）
db.prepare('SELECT id, name FROM users WHERE name = ? AND password = ?').all(name, password);
```

証跡：[`58_sqli_demo.txt`](../evidence/theme5/58_sqli_demo.txt)

| 入力（name／password） | 文字列連結で組み立てたSQL | 連結 | プレースホルダ |
|---|---|---|---|
| `alice`／`alice-secret`（正しい） | `... WHERE name = 'alice' AND password = 'alice-secret'` | 成功 | 成功 |
| `alice`／`wrong` | `... WHERE name = 'alice' AND password = 'wrong'` | 失敗 | 失敗 |
| `admin' --`／なんでもよい | `... WHERE name = 'admin' --' AND password = '...'` | **adminでログイン成功** | 失敗 |
| `x' OR '1'='1`／`x' OR '1'='1` | `... WHERE name = 'x' OR '1'='1' AND password = 'x' OR '1'='1'` | **全ユーザが返る** | 失敗 |

- 3つ目は，`'` で名前の文字列を閉じたうえで `--`（SQLのコメント）以降を無効にしており，**パスワードの確認自体が消えている**．
- 4つ目は，`OR '1'='1'` で条件を常に真にしており，全ユーザの情報が返ってくる．
- `;` で区切って `DROP TABLE` などの別の命令を続けて実行させる攻撃もある．（`node:sqlite` の `prepare()` は最初の1文だけを実行し，`;` 以降は無視することを確認した．そのためこの形は通りにくいが，上の2つは1文の中で起きるので防げない．）

**プリペアドステートメントで防げる理由：** `prepare()` の時点でSQLの構造（どこが条件で，どこに値が入るか）が確定し，`?` に渡した値は後から**データとしてだけ**扱われる．値の中に `'` や `--` があってもSQLの一部として解釈されることはない．そのため，`server.js` のSQLはすべて `?` 付きで書き，入力値を文字列連結に使っていない．（自分で `'` をエスケープする方法は漏れが起きやすいので避ける．）

---

## 59. 登録データの編集・削除機能

APIと画面の両方を実装した．

### API

| メソッド | パス | 内容 | 成功 | エラー |
|---|---|---|---|---|
| PUT | `/api/items/{id}` | 全体を置き換える．`name` 必須，`note` は省略すると空になる | 200 | 400, 404 |
| PATCH | `/api/items/{id}` | 送った項目（`name` / `note`）だけ変更する | 200 | 400, 404 |
| DELETE | `/api/items/{id}` | 削除する | 204 | 404 |

```js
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
  const name = 'name' in body ? body.name.trim() : current.name;   // 送られなかった項目は今の値のまま
  const note = 'note' in body ? body.note : current.note;
  sql.update.run(name, note, id);
  res.json(sql.get.get(id));
});

app.delete('/api/items/:id', (req, res) => {
  const id = toId(req.params.id);
  const { changes } = id ? sql.remove.run(id) : { changes: 0 };   // 削除できた件数
  if (changes === 0) return notFound(res, req.params.id);
  res.status(204).end();
});
```

テーマ4では配列を `findIndex` / `splice` で操作していたところが，`UPDATE ... WHERE id = ?` / `DELETE ... WHERE id = ?` に置き換わった．DELETEは先に存在確認をしなくても，`run()` が返す `changes`（影響した行数）が0かどうかで404を判定できる．

### curlでの動作確認

証跡：[`59_update_delete.txt`](../evidence/theme5/59_update_delete.txt)（課題58でフォームから登録した id=4「ぶどう／山梨県産」を使用）

```
$ curl -s http://localhost:3000/api/items/4
{"id":4,"name":"ぶどう","note":"山梨県産","created_at":"2026-12-04 00:50:18","updated_at":"2026-12-04 00:50:18"}

$ curl -i -X PUT http://localhost:3000/api/items/4 -H 'Content-Type: application/json' -d '{"name":"シャインマスカット"}'
HTTP/1.1 200 OK
...
{"id":4,"name":"シャインマスカット","note":"","created_at":"2026-12-04 00:50:18","updated_at":"2026-12-04 00:50:20"}
                                     ↑ PUTは全体の置き換えなので，送らなかった note は空になる

$ curl -i -X PATCH http://localhost:3000/api/items/4 -H 'Content-Type: application/json' -d '{"note":"長野県産"}'
HTTP/1.1 200 OK
...
{"id":4,"name":"シャインマスカット","note":"長野県産","created_at":"2026-12-04 00:50:18","updated_at":"2026-12-04 00:50:20"}
                ↑ PATCHは送った note だけが変わり，name はそのまま

$ curl -i -X PATCH http://localhost:3000/api/items/4 -H 'Content-Type: application/json' -d '{"name":""}'
HTTP/1.1 400 Bad Request
...
{"error":"Bad Request","message":"name は1〜50文字で指定してください"}

$ curl -i -X PUT http://localhost:3000/api/items/99 -H 'Content-Type: application/json' -d '{"name":"x"}'
HTTP/1.1 404 Not Found
...
{"error":"Not Found","message":"id=99 のアイテムは存在しません"}

$ curl -i -X DELETE http://localhost:3000/api/items/5
HTTP/1.1 204 No Content
X-Powered-By: Express

$ curl -i -X DELETE http://localhost:3000/api/items/5
HTTP/1.1 404 Not Found
...
{"error":"Not Found","message":"id=5 のアイテムは存在しません"}

$ sqlite3 -header -column data/app.db 'SELECT id, name, note, created_at, updated_at FROM items'
id  name       note  created_at           updated_at
--  ---------  ----  -------------------  -------------------
1   りんご            2026-12-04 00:50:18  2026-12-04 00:50:18
2   バナナ            2026-12-04 00:50:18  2026-12-04 00:50:18
3   みかん            2026-12-04 00:50:18  2026-12-04 00:50:18
4   シャインマスカット  長野県産  2026-12-04 00:50:18  2026-12-04 00:50:20
```

テーマ4との違いとして，**サーバを再起動してもデータが残っている**ことも確認した（証跡ファイルの末尾）．

### 画面からの編集・削除

一覧の「編集」を押すとその行が入力欄に変わり，「保存」で `PATCH /api/items/{id}` を，「削除」は確認ダイアログの後に `DELETE /api/items/{id}` を `fetch` で送る（[`app/public/app.js`](app/public/app.js)）．

**① 編集中**（id=4の「編集」を押し，名前とメモを書き換えた状態）

![編集中](../evidence/theme5/59_1_editing.png)

**② 保存後**（名前・メモ・更新日時が変わった）

![保存後](../evidence/theme5/59_2_updated.png)

**③ 削除後**（id=2「バナナ」の「削除」を押し，確認ダイアログでOK）

![削除後](../evidence/theme5/59_3_deleted.png)

画面操作の後にDBを直接見ても，同じ内容になっている（[`59_ui_db_check.txt`](../evidence/theme5/59_ui_db_check.txt)）．

```
$ sqlite3 -header -column data/app.db 'SELECT * FROM items'
id  name       note  created_at           updated_at
--  ---------  ----  -------------------  -------------------
1   りんご            2026-12-04 00:51:13  2026-12-04 00:51:13
3   みかん            2026-12-04 00:51:13  2026-12-04 00:51:13
4   シャインマスカット  長野県産  2026-12-04 00:51:14  2026-12-04 00:51:16
```
