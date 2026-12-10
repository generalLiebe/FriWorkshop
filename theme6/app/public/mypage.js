// マイページ：ログインしていれば自分の情報を表示し，していなければ案内を出す
const $ = (id) => document.getElementById(id);

async function load() {
  const res = await fetch('/api/me');
  if (res.status === 401) {             // 未ログイン
    const body = await res.json();
    $('flash').textContent = `${res.status} ${body.message}`;
    $('flash').classList.add('error');
    $('flash').hidden = false;
    $('guest').hidden = false;
    return;
  }
  const user = await res.json();
  const members = await (await fetch('/api/members')).json();
  $('welcome').textContent = members.message;
  $('user-id').textContent = user.id;
  $('user-name').textContent = user.username;
  $('user-created').textContent = user.created_at;
  $('member').hidden = false;
}

$('logout').addEventListener('click', async () => {
  await fetch('/api/logout', { method: 'POST' });
  location.href = '/?logout';
});

load();
