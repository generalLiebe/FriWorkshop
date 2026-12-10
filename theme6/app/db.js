// ユーザ情報を保存するDB（テーマ5と同じく node:sqlite を使用）
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dataDir = fileURLToPath(new URL('./data/', import.meta.url));
mkdirSync(dataDir, { recursive: true });

export const dbPath = process.env.DB_PATH ?? `${dataDir}auth.db`;
export const db = new DatabaseSync(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT    NOT NULL UNIQUE COLLATE NOCASE,  -- 大文字・小文字を区別せずに重複を禁止
    password_hash TEXT    NOT NULL,                        -- 生のパスワードは保存しない
    created_at    TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))
  );
`);
