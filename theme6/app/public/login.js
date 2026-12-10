// ログイン・ユーザ登録フォームの送信
const flash = document.getElementById('flash');

function showFlash(message, isError = false) {
  flash.textContent = message;          // textContent なので，HTMLとして解釈されない（XSS対策）
  flash.classList.toggle('error', isError);
  flash.hidden = false;
}

async function postJson(url, data) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return { res, body: await res.json() };
}

const formData = (form) => Object.fromEntries(new FormData(form));

document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const { res, body } = await postJson('/api/login', formData(e.target));
  if (!res.ok) return showFlash(body.message, true);
  location.href = '/mypage.html';       // ログインできたらマイページへ
});

document.getElementById('register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const { res, body } = await postJson('/api/register', formData(e.target));
  if (!res.ok) return showFlash(body.message, true);
  showFlash(`「${body.username}」を登録しました．ログインしてください．`);
  e.target.reset();
});

if (new URLSearchParams(location.search).has('logout')) {
  showFlash('ログアウトしました．');
  history.replaceState(null, '', '/');
}
