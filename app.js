const STORAGE_KEY = 'daily-diary-v1';

const elements = {
  date: document.querySelector('#entryDate'),
  weekday: document.querySelector('#weekday'),
  diary: document.querySelector('#diaryText'),
  highlights: document.querySelector('#highlights'),
  status: document.querySelector('#saveStatus'),
  todoForm: document.querySelector('#todoForm'),
  todoInput: document.querySelector('#todoInput'),
  todoList: document.querySelector('#todoList'),
  todoCount: document.querySelector('#todoCount'),
  previous: document.querySelector('#previousDay'),
  next: document.querySelector('#nextDay'),
  install: document.querySelector('#installButton')
};

let selectedDate = localDateString(new Date());
let saveTimer;
let deferredInstallPrompt;

function localDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function fromDateString(value) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function getStore() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; }
  catch { return {}; }
}

function setStore(store) { localStorage.setItem(STORAGE_KEY, JSON.stringify(store)); }
function defaultEntry() { return { diary: '', highlights: '', todos: [] }; }

function updateDateHeading() {
  const date = fromDateString(selectedDate);
  elements.weekday.textContent = date.toLocaleDateString(undefined, { weekday: 'long' });
  elements.date.value = selectedDate;
}

function loadEntry() {
  const store = getStore();
  const entry = store[selectedDate] || defaultEntry();
  elements.diary.value = entry.diary || '';
  elements.highlights.value = entry.highlights || '';
  renderTodos(entry.todos || []);
  updateDateHeading();
  elements.status.textContent = 'Saved';
}

function saveEntry() {
  clearTimeout(saveTimer);
  elements.status.textContent = 'Saving…';
  saveTimer = setTimeout(() => {
    const store = getStore();
    store[selectedDate] = {
      diary: elements.diary.value,
      highlights: elements.highlights.value,
      todos: readTodos()
    };
    setStore(store);
    elements.status.textContent = 'Saved';
  }, 350);
}

function readTodos() {
  return Array.from(elements.todoList.querySelectorAll('.todo-item')).map(item => ({
    text: item.querySelector('span').textContent,
    done: item.querySelector('input').checked
  }));
}

function renderTodos(todos) {
  elements.todoList.replaceChildren();
  todos.forEach(todo => {
    const item = document.createElement('li');
    item.className = `todo-item${todo.done ? ' done' : ''}`;

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = todo.done;
    checkbox.setAttribute('aria-label', `Mark ${todo.text} complete`);

    const text = document.createElement('span');
    text.textContent = todo.text;

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = '×';
    remove.setAttribute('aria-label', `Delete ${todo.text}`);

    checkbox.addEventListener('change', () => { item.classList.toggle('done', checkbox.checked); saveEntry(); });
    remove.addEventListener('click', () => { item.remove(); updateTodoCount(); saveEntry(); });

    item.append(checkbox, text, remove);
    elements.todoList.append(item);
  });
  updateTodoCount();
}

function updateTodoCount() {
  const todos = readTodos();
  const remaining = todos.filter(todo => !todo.done).length;
  elements.todoCount.textContent = remaining ? `${remaining} left` : '';
}

function changeDay(days) {
  clearTimeout(saveTimer);
  const date = fromDateString(selectedDate);
  date.setDate(date.getDate() + days);
  selectedDate = localDateString(date);
  loadEntry();
}

elements.date.addEventListener('change', event => {
  if (event.target.value) { selectedDate = event.target.value; loadEntry(); }
});

elements.diary.addEventListener('input', saveEntry);
elements.highlights.addEventListener('input', saveEntry);
elements.previous.addEventListener('click', () => changeDay(-1));
elements.next.addEventListener('click', () => changeDay(1));

elements.todoForm.addEventListener('submit', event => {
  event.preventDefault();
  const text = elements.todoInput.value.trim();
  if (!text) return;

  const item = document.createElement('li');
  item.className = 'todo-item';
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  const span = document.createElement('span');
  span.textContent = text;
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.textContent = '×';

  checkbox.addEventListener('change', () => { item.classList.toggle('done', checkbox.checked); updateTodoCount(); saveEntry(); });
  remove.addEventListener('click', () => { item.remove(); updateTodoCount(); saveEntry(); });

  item.append(checkbox, span, remove);
  elements.todoList.append(item);
  elements.todoInput.value = '';
  updateTodoCount();
  saveEntry();
});

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  elements.install.hidden = false;
});

elements.install.addEventListener('click', async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  elements.install.hidden = true;
});

window.addEventListener('appinstalled', () => { elements.install.hidden = true; });

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}

loadEntry();
