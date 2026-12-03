// 課題58：SQLインジェクションの実験（メモリ上の使い捨てDBで行う）
import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync(':memory:');
db.exec(`
  CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT, password TEXT);
  INSERT INTO users (name, password) VALUES
    ('alice', 'alice-secret'), ('bob', 'bob-secret'), ('admin', 'admin-secret');
`);

// ログイン画面に入力されたつもりの値
const inputs = [
  { name: 'alice', password: 'alice-secret' },   // 正しい入力
  { name: 'alice', password: 'wrong' },          // パスワード違い
  { name: "admin' --", password: 'なんでもよい' }, // 攻撃：以降をコメントにする
  { name: "x' OR '1'='1", password: "x' OR '1'='1" }, // 攻撃：条件を常に真にする
];

console.log('=== ✗ 文字列連結でSQLを組み立てた場合（危険） ===');
for (const { name, password } of inputs) {
  const query = `SELECT id, name FROM users WHERE name = '${name}' AND password = '${password}'`;
  const rows = db.prepare(query).all();
  console.log(`\n入力: name=${JSON.stringify(name)}, password=${JSON.stringify(password)}`);
  console.log(`実行されるSQL: ${query}`);
  console.log(`結果: ${rows.length ? 'ログイン成功 → ' + JSON.stringify(rows) : 'ログイン失敗'}`);
}

console.log('\n=== ✓ プレースホルダ（?）を使った場合（安全） ===');
const login = db.prepare('SELECT id, name FROM users WHERE name = ? AND password = ?');
for (const { name, password } of inputs) {
  const rows = login.all(name, password);
  console.log(`\n入力: name=${JSON.stringify(name)}, password=${JSON.stringify(password)}`);
  console.log(`結果: ${rows.length ? 'ログイン成功 → ' + JSON.stringify(rows) : 'ログイン失敗'}`);
}
