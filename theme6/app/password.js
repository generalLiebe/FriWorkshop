// 課題62・63：パスワードのハッシュ化と照合（Node.js標準の crypto.scrypt を使用）
import { scrypt, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scrypt);

// scrypt のパラメータ（OWASP Password Storage Cheat Sheet の推奨値：N=2^17, r=8, p=1）
const LOG_N = 17;          // N = 2^17：計算に必要なメモリと時間を決める（大きいほど総当たりに強い）
const R = 8;               // ブロックサイズ
const P = 1;               // 並列度
const KEY_LEN = 64;        // 出力するハッシュの長さ（バイト）
const SALT_LEN = 16;       // ソルトの長さ（バイト）

const options = (logN, r, p) => ({ N: 2 ** logN, r, p, maxmem: 256 * 1024 * 1024 });

// パスワード → 保存用の文字列「scrypt$17$8$1$<ソルト>$<ハッシュ>」
export async function hashPassword(password) {
  const salt = randomBytes(SALT_LEN);                      // ユーザごとに異なるランダムなソルト
  const hash = await scryptAsync(password, salt, KEY_LEN, options(LOG_N, R, P));
  return ['scrypt', LOG_N, R, P, salt.toString('base64'), hash.toString('base64')].join('$');
}

// 入力されたパスワードと，保存してある文字列を照合する
export async function verifyPassword(password, stored) {
  const [algo, logN, r, p, saltB64, hashB64] = stored.split('$');
  if (algo !== 'scrypt') return false;
  const expected = Buffer.from(hashB64, 'base64');
  // 保存時と同じソルト・同じパラメータで計算し直す
  const actual = await scryptAsync(password, Buffer.from(saltB64, 'base64'), expected.length,
    options(Number(logN), Number(r), Number(p)));
  // 一致するかを「常に同じ時間で」比べる（途中で打ち切ると，時間の差から推測されるおそれがある）
  return timingSafeEqual(actual, expected);
}
