-- 課題53：レコードの追加・検索
INSERT INTO users (name, email, age) VALUES ('山田 太郎', 'taro@example.com', 21);
INSERT INTO users (name, email, age) VALUES
  ('佐藤 花子', 'hanako@example.com', 22),
  ('鈴木 一郎', 'ichiro@example.com', 20),
  ('高橋 美咲', 'misaki@example.com', 23),
  ('田中 健',   'ken@example.com',    21);

SELECT * FROM users;
SELECT name, age FROM users WHERE age >= 22;
SELECT * FROM users WHERE name LIKE '%田%';
SELECT COUNT(*) AS 人数, AVG(age) AS 平均年齢 FROM users;

-- 制約の確認（どちらもエラーになり，追加されない）
INSERT INTO users (name, email, age) VALUES ('重複 次郎', 'taro@example.com', 30);
INSERT INTO users (email, age) VALUES ('noname@example.com', 30);
