// 課題57〜59：アプリ用DBの接続と初期化
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dataDir = fileURLToPath(new URL('./data/', import.meta.url));
mkdirSync(dataDir, { recursive: true });

// 環境変数 DB_PATH で切り替え可能（既定は data/app.db．data/ は .gitignore 済み）
export const dbPath = process.env.DB_PATH ?? `${dataDir}app.db`;
export const db = new DatabaseSync(dbPath);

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

// 初回起動時（テーブルが空のとき）だけ，テーマ4と同じ初期データを入れる
const { count } = db.prepare('SELECT COUNT(*) AS count FROM items').get();
if (count === 0) {
  const insert = db.prepare('INSERT INTO items (name) VALUES (?)');
  for (const name of ['りんご', 'バナナ', 'みかん']) insert.run(name);
}
