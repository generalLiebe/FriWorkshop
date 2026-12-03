-- 課題55：複数条件での検索・並べ替え，複数テーブルの結合
-- 複数条件（AND / OR）＋並べ替え
SELECT id, name, age FROM users
WHERE age >= 21 AND email LIKE '%@example.com'
ORDER BY age DESC, name ASC;

SELECT id, name, age FROM users
WHERE age = 20 OR name LIKE '高橋%'
ORDER BY id;

-- 2つ目のテーブル：投稿（users と 1対多）
PRAGMA foreign_keys = ON;
CREATE TABLE posts (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,  -- 外部キー
  title      TEXT    NOT NULL,
  likes      INTEGER NOT NULL DEFAULT 0 CHECK (likes >= 0),
  created_at TEXT    NOT NULL DEFAULT (datetime('now', 'localtime'))
);

INSERT INTO posts (user_id, title, likes) VALUES
  (1, 'SQLを始めました',          3),
  (1, 'JOINがわかってきた',       8),
  (2, 'Expressでサーバを作った',  5),
  (3, '今日のゼミのメモ',         1),
  (2, 'CSS Gridが便利',           12);

-- 存在しないユーザへの投稿は外部キー制約で拒否される
INSERT INTO posts (user_id, title) VALUES (99, '幽霊の投稿');

-- INNER JOIN：投稿と投稿者名を結合（いいね数の多い順）
SELECT p.id, u.name AS 投稿者, p.title, p.likes
FROM posts AS p
JOIN users AS u ON p.user_id = u.id
WHERE p.likes >= 3
ORDER BY p.likes DESC;

-- LEFT JOIN＋GROUP BY：投稿していないユーザも含めて投稿数を集計
SELECT u.name, COUNT(p.id) AS 投稿数, COALESCE(SUM(p.likes), 0) AS いいね合計
FROM users AS u
LEFT JOIN posts AS p ON p.user_id = u.id
GROUP BY u.id
ORDER BY 投稿数 DESC, u.id;
