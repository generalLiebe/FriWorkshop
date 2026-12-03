-- 課題52：ユーザ情報テーブル
PRAGMA foreign_keys = ON;

CREATE TABLE users (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,          -- 自動採番される主キー
  name       TEXT    NOT NULL,                           -- 名前（必須）
  email      TEXT    NOT NULL UNIQUE,                    -- メールアドレス（必須・重複不可）
  age        INTEGER CHECK (age >= 0),                   -- 年齢（任意・0以上）
  created_at TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))  -- 登録日時（自動）
);
