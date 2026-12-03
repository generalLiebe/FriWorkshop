-- 課題54：レコードの更新・削除
UPDATE users SET age = 22 WHERE id = 1;
SELECT changes() AS 更新件数;
SELECT * FROM users WHERE id = 1;

DELETE FROM users WHERE id = 5;
SELECT changes() AS 削除件数;
SELECT * FROM users;

-- WHERE句を付け忘れた場合（トランザクション内で試して最後に取り消す）
BEGIN;
UPDATE users SET age = 0;
SELECT changes() AS 更新件数;
SELECT id, name, age FROM users;
DELETE FROM users;
SELECT changes() AS 削除件数;
SELECT COUNT(*) AS 残り件数 FROM users;
ROLLBACK;

SELECT COUNT(*) AS 取り消し後の件数 FROM users;
