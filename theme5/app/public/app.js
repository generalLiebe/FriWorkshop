// 一覧の表示と編集・削除（課題58・59）
const tbody = document.getElementById('items');
const flash = document.getElementById('flash');
const params = new URLSearchParams(location.search);
const addedId = Number(params.get('added'));

function showFlash(message, isError = false) {
  flash.textContent = message;
  flash.classList.toggle('error', isError);
  flash.hidden = false;
}

// 要素を作るヘルパー．文字列は textContent で入れるので，<script> などを入力されてもHTMLとして解釈されない（XSS対策）
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

async function loadItems() {
  const res = await fetch('/api/items');
  const items = await res.json();
  tbody.replaceChildren(...items.map(renderRow));
}

function renderRow(item) {
  const tr = el('tr', { className: item.id === addedId ? 'highlight' : '' },
    el('td', {}, String(item.id)),
    el('td', {}, item.name),
    el('td', {}, item.note),
    el('td', { className: 'date' }, item.updated_at),
    el('td', { className: 'ops' },
      el('button', { className: 'secondary', textContent: '編集', onclick: () => startEdit(tr, item) }),
      el('button', { className: 'danger', textContent: '削除', onclick: () => removeItem(item) }),
    ),
  );
  return tr;
}

// 行をその場で入力欄に切り替える
function startEdit(tr, item) {
  const nameInput = el('input', { value: item.name, maxLength: 50, required: true, ariaLabel: '名前' });
  const noteInput = el('input', { value: item.note, maxLength: 200, ariaLabel: 'メモ' });
  tr.replaceChildren(
    el('td', {}, String(item.id)),
    el('td', {}, nameInput),
    el('td', {}, noteInput),
    el('td', { className: 'date' }, item.updated_at),
    el('td', { className: 'ops' },
      el('button', { textContent: '保存', onclick: () => saveItem(item.id, nameInput.value, noteInput.value) }),
      el('button', { className: 'secondary', textContent: '取消', onclick: loadItems }),
    ),
  );
  nameInput.focus();
}

async function saveItem(id, name, note) {
  const res = await fetch(`/api/items/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, note }),
  });
  const data = await res.json();
  if (!res.ok) return showFlash(data.message, true);
  showFlash(`ID ${id} を「${data.name}」に更新しました．`);
  loadItems();
}

async function removeItem(item) {
  if (!confirm(`「${item.name}」を削除しますか？`)) return;
  const res = await fetch(`/api/items/${item.id}`, { method: 'DELETE' });
  if (res.status !== 204) return showFlash((await res.json()).message, true);
  showFlash(`「${item.name}」を削除しました．`);
  loadItems();
}

if (addedId) showFlash(`ID ${addedId} を登録しました．`);
if (params.get('error')) showFlash(params.get('error'), true);
if (params.size) history.replaceState(null, '', '/'); // 再読み込みでメッセージが残らないようにする
loadItems();
