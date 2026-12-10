// 課題63〜68：ユーザ登録・ログイン・セッション管理・ログアウト・認証が必要なAPI
import express from 'express';
import session from 'express-session';
import { createServer } from 'node:https';
import { readFileSync, existsSync } from 'node:fs';
import { db } from './db.js';
import { hashPassword, verifyPassword } from './password.js';

const PORT = process.env.PORT ?? 3443;

// セッションの秘密鍵は環境変数から読み込む（ソースコードに直書きしない）
const SESSION_SECRET = process.env.SESSION_SECRET;
if (!SESSION_SECRET) {
  console.error('環境変数 SESSION_SECRET が設定されていません．.env.example を参考に .env を作成してください．');
  process.exit(1);
}

const certPath = new URL('./certs/', import.meta.url);
if (!existsSync(new URL('cert.pem', certPath))) {
  console.error('証明書がありません．先に `npm run cert` を実行してください．');
  process.exit(1);
}

const app = express();

// ---- 共通の設定 ----
app.use(express.json());

// 課題69：XSS対策の一つ．このサイト自身から読み込んだスクリプト以外は実行させない
app.use((req, res, next) => {
  res.set('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'");
  next();
});

// 課題65・66：セッション管理（セッションIDはクッキー「sid」に入れてやり取りする）
app.use(session({
  name: 'sid',                    // クッキー名（既定の connect.sid だとExpressを使っていることが分かるため変更）
  secret: SESSION_SECRET,         // セッションIDの署名に使う秘密鍵
  resave: false,                  // 内容が変わっていないセッションは保存し直さない
  saveUninitialized: false,       // ログインするまではセッション（クッキー）を作らない
  cookie: {
    httpOnly: true,               // JavaScript（document.cookie）から読めないようにする
    secure: true,                 // HTTPSの通信でだけ送る
    sameSite: 'lax',              // 他のサイトから送られるリクエストには原則付けない
    maxAge: 30 * 60 * 1000,       // 有効期限：30分
  },
}));

// 課題69：CSRF対策の一つ．状態を変えるリクエストで，Originヘッダーが自サイト以外なら拒否する
app.use((req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('Origin');
  if (origin && origin !== `https://${req.get('Host')}`) {
    return res.status(403).json({ error: 'Forbidden', message: '他のサイトからのリクエストは受け付けません' });
  }
  next();
});

app.use(express.static(new URL('./public/', import.meta.url).pathname));

// ---- SQL ----
const sql = {
  findByName: db.prepare('SELECT * FROM users WHERE username = ?'),
  findById:   db.prepare('SELECT id, username, created_at FROM users WHERE id = ?'),
  insert:     db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)'),
};

// ---- 入力チェック ----
const isValidUsername = (v) => typeof v === 'string' && /^[A-Za-z0-9_]{3,20}$/.test(v);
const isValidPassword = (v) => typeof v === 'string' && v.length >= 8 && v.length <= 128;

// express-session のコールバック形式の関数を，await で使えるようにする
const regenerate = (req) => new Promise((ok, ng) => req.session.regenerate((e) => (e ? ng(e) : ok())));
const saveSession = (req) => new Promise((ok, ng) => req.session.save((e) => (e ? ng(e) : ok())));
const destroy = (req) => new Promise((ok, ng) => req.session.destroy((e) => (e ? ng(e) : ok())));

// 課題68：ログインしていなければ401を返すミドルウェア
function requireAuth(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Unauthorized', message: 'ログインが必要です' });
  }
  next();
}

// 課題63：ユーザ登録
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

// 課題64：ユーザが存在しないときも同じだけ時間がかかるよう，照合用のダミーのハッシュを用意しておく
const DUMMY_HASH = await hashPassword('dummy-password-for-timing');

// 課題64・65：ログイン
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
  await regenerate(req);          // 課題65：ログイン前のセッションIDを捨てて，新しいIDを発行する
  req.session.userId = user.id;
  req.session.username = user.username;
  await saveSession(req);
  res.json({ message: 'ログインしました', user: { id: user.id, username: user.username } });
});

// 課題67：ログアウト
app.post('/api/logout', async (req, res) => {
  await destroy(req);             // サーバ側のセッション情報を削除する
  res.clearCookie('sid', { httpOnly: true, secure: true, sameSite: 'lax' });  // ブラウザのクッキーも消す
  res.json({ message: 'ログアウトしました' });
});

// 課題68：ログインしているユーザだけが使えるAPI
app.get('/api/me', requireAuth, (req, res) => {
  res.json(sql.findById.get(req.session.userId));
});

app.get('/api/members', requireAuth, (req, res) => {
  res.json({ message: `${req.session.username} さん，会員限定のページへようこそ！` });
});

app.use((req, res) => {
  res.status(404).json({ error: 'Not Found', message: `${req.method} ${req.path} は存在しません` });
});

app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status ?? 500;
  res.status(status).json({
    error: status === 400 ? 'Bad Request' : 'Internal Server Error',
    message: status === 400 ? 'リクエストボディが不正です' : 'サーバ内部でエラーが発生しました',
  });
});

// HTTPSで起動する（Secure属性付きのクッキーはHTTPSでしか送られないため）
createServer({
  key: readFileSync(new URL('key.pem', certPath)),
  cert: readFileSync(new URL('cert.pem', certPath)),
}, app).listen(PORT, () => {
  console.log(`Server listening on https://localhost:${PORT}`);
});
