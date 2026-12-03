// 課題56：Node.js（組み込みの node:sqlite）からDBに接続し，テーブル一覧を表示する
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { relative } from 'node:path';

// 課題51〜55で作ったDBファイル（引数で別のファイルも指定できる）
const dbPath = process.argv[2] ?? fileURLToPath(new URL('../db/workshop.db', import.meta.url));
const db = new DatabaseSync(dbPath, { readOnly: true });

console.log(`接続しました: ${relative(process.cwd(), dbPath)}`);
console.log(`SQLiteのバージョン: ${db.prepare('SELECT sqlite_version() AS v').get().v}`);

// sqlite_master（スキーマ情報を持つ特別なテーブル）からテーブル名を取得
const tables = db
  .prepare(`SELECT name FROM sqlite_master
            WHERE type = 'table' AND name NOT LIKE 'sqlite_%'
            ORDER BY name`)
  .all();

console.log('\nテーブル一覧:');
for (const { name } of tables) {
  // テーブル名はプレースホルダにできないので，sqlite_master から得た名前だけを "..." で囲んで使う
  const { count } = db.prepare(`SELECT COUNT(*) AS count FROM "${name}"`).get();
  const columns = db.prepare(`PRAGMA table_info("${name}")`).all().map((c) => c.name);
  console.log(`- ${name}（${count}件）: ${columns.join(', ')}`);
}

db.close();
