const vscode = acquireVsCodeApi();

const form = document.getElementById('memo-form');
const input = document.getElementById('memo-input');
const errorBanner = document.getElementById('memo-error');
const list = document.getElementById('memo-list');
const emptyState = document.getElementById('memo-empty');
const template = document.getElementById('memo-template');

let memos = [];

function render(nextMemos) {
  memos = Array.isArray(nextMemos) ? nextMemos : [];
  vscode.setState({ memos });

  if (!memos.length) {
    emptyState.classList.remove('hidden');
  } else {
    emptyState.classList.add('hidden');
  }

  list.textContent = '';
  memos.forEach((memo) => {
    list.appendChild(createMemoElement(memo));
  });
}

function createMemoElement(memo) {
  const fragment = template.content.cloneNode(true);
  const item = fragment.querySelector('.mp-item');

  if (!item) {
    return document.createElement('li');
  }

  item.dataset.id = memo.id;
  const textEl = item.querySelector('.mp-item-text');
  const metaEl = item.querySelector('.mp-item-meta');

  if (textEl) {
    textEl.textContent = memo.text;
    textEl.addEventListener('dblclick', () => handleEdit(memo.id));
  }

  if (metaEl) {
    metaEl.textContent = formatTimestamp(memo.createdAt);
  }

  const editButton = item.querySelector('[data-action="edit"]');
  const deleteButton = item.querySelector('[data-action="delete"]');

  if (editButton instanceof HTMLButtonElement) {
    editButton.addEventListener('click', () => handleEdit(memo.id));
  }

  if (deleteButton instanceof HTMLButtonElement) {
    deleteButton.addEventListener('click', () => handleDelete(memo.id));
  }

  return item;
}

function formatTimestamp(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
}

function handleEdit(id) {
  const target = memos.find((memo) => memo.id === id);
  if (!target) {
    return;
  }

  const updated = window.prompt('メモを編集', target.text);
  if (updated === null) {
    return;
  }

  const trimmed = updated.trim();
  if (!trimmed) {
    showError('メモは空にできません');
    return;
  }

  vscode.postMessage({ type: 'updateMemo', id, text: trimmed });
}

function handleDelete(id) {
  vscode.postMessage({ type: 'deleteMemo', id });
}

function showError(message) {
  if (!errorBanner) {
    return;
  }

  errorBanner.textContent = message;
  window.setTimeout(() => {
    if (errorBanner.textContent === message) {
      errorBanner.textContent = '';
    }
  }, 3000);
}

form?.addEventListener('submit', (event) => {
  event.preventDefault();
  const value = input?.value ?? '';
  const trimmed = value.trim();

  if (!trimmed) {
    showError('メモの内容を入力してください');
    return;
  }

  vscode.postMessage({ type: 'addMemo', text: trimmed });

  if (input) {
    input.value = '';
    input.focus();
  }
});

window.addEventListener('message', (event) => {
  const message = event.data;
  if (!message || typeof message !== 'object') {
    return;
  }

  if (message.type === 'sync') {
    render(message.memos ?? []);
    clearError();
  }
});

function clearError() {
  if (errorBanner) {
    errorBanner.textContent = '';
  }
}

const state = vscode.getState();
if (state?.memos) {
  render(state.memos);
}

vscode.postMessage({ type: 'ready' });
