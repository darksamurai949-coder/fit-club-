// Общие функции для всех страниц сайта

const DB_KEY = 'fitclub_db';
const USER_KEY = 'fitclub_user';

// true, если сайт запущен через server.js и данные пишутся прямо в db.json
let useServer = false;
let saveQueue = Promise.resolve();

const ROLE_NAMES = { admin: 'администратор', trainer: 'тренер', client: 'клиент' };


/* ---------- Хэш пароля (SHA-256) ---------- */

const SHA_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
];

function rotateRight(x, n) {
  return (x >>> n) | (x << (32 - n));
}

function sha256(text) {
  const bytes = Array.from(new TextEncoder().encode(text));
  const bitLength = bytes.length * 8;

  // дополняем сообщение до длины, кратной 64 байтам
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) {
    bytes.push(0);
  }
  for (let i = 0; i < 4; i++) {
    bytes.push(0);
  }
  bytes.push((bitLength >>> 24) & 255, (bitLength >>> 16) & 255, (bitLength >>> 8) & 255, bitLength & 255);

  const hash = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const w = new Array(64);

  for (let offset = 0; offset < bytes.length; offset += 64) {
    for (let i = 0; i < 16; i++) {
      const j = offset + i * 4;
      w[i] = (bytes[j] << 24) | (bytes[j + 1] << 16) | (bytes[j + 2] << 8) | bytes[j + 3];
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotateRight(w[i - 15], 7) ^ rotateRight(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotateRight(w[i - 2], 17) ^ rotateRight(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }

    let [a, b, c, d, e, f, g, h] = hash;
    for (let i = 0; i < 64; i++) {
      const S1 = rotateRight(e, 6) ^ rotateRight(e, 11) ^ rotateRight(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA_K[i] + w[i]) | 0;
      const S0 = rotateRight(a, 2) ^ rotateRight(a, 13) ^ rotateRight(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }

    [a, b, c, d, e, f, g, h].forEach((value, i) => {
      hash[i] = (hash[i] + value) | 0;
    });
  }

  return hash.map(x => ('00000000' + (x >>> 0).toString(16)).slice(-8)).join('');
}


/* ---------- Работа с базой данных (db.json) ---------- */

// Если сайт запущен через server.js, данные читаются из data/db.json и записываются обратно в него.
// Без сервера браузер не может писать в файл, поэтому изменения хранятся в localStorage.

function readLocal() {
  try {
    return localStorage.getItem(DB_KEY);
  } catch (e) {
    return null;
  }
}

// Возвращает промис, чтобы после записи можно было, например, перейти на другую страницу
function saveDB(db) {
  if (useServer) {
    const body = JSON.stringify(db, null, 2);

    // сохраняем по очереди, чтобы записи не обгоняли друг друга
    saveQueue = saveQueue
      .then(() => fetch('api/db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: body
      }))
      .then(response => {
        if (!response.ok) throw new Error(response.status);
      })
      .catch(() => toast('Не удалось сохранить данные в db.json', true));
    return saveQueue;
  }

  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch (e) {
    console.log('localStorage недоступен, изменения не сохранятся');
  }
  return Promise.resolve();
}

// Старые данные (из localStorage или db.json без расписания) дополняем новыми таблицами
function ensureTables(db) {
  if (!db) return db;
  ['trainings', 'bookings'].forEach(name => {
    if (!Array.isArray(db[name])) db[name] = [];
  });
  return db;
}

async function loadDB() {
  return ensureTables(await loadDBRaw());
}

async function loadDBRaw() {
  // 1. пробуем сервер
  try {
    const response = await fetch('api/db');
    if (response.ok) {
      useServer = true;
      return await response.json();
    }
  } catch (e) {
    console.log('Сервер не запущен, работаем без него');
  }

  // 2. данные, сохранённые в браузере
  const saved = readLocal();
  if (saved) {
    return JSON.parse(saved);
  }

  // 3. первый запуск: читаем db.json, а если не получилось, то запасную копию из db-data.js
  let db = null;
  try {
    const response = await fetch('data/db.json');
    if (response.ok) db = await response.json();
  } catch (e) {
    console.log('db.json не открылся, берём запасную копию');
  }
  if (!db && window.FITCLUB_DB) {
    db = JSON.parse(JSON.stringify(window.FITCLUB_DB));
  }
  if (!db) {
    alert('Не удалось загрузить базу данных');
    return null;
  }

  saveDB(db);
  return db;
}

async function resetDB() {
  try {
    localStorage.removeItem(DB_KEY);
    sessionStorage.removeItem(USER_KEY);
  } catch (e) {
    console.log('Не удалось очистить хранилище');
  }

  try {
    await fetch('api/reset', { method: 'POST' });
  } catch (e) {
    console.log('Сервер не запущен, сбрасывать в файле нечего');
  }

  location.href = 'index.html';
}


/* ---------- Вход и роли ---------- */

function getUser() {
  try {
    return JSON.parse(sessionStorage.getItem(USER_KEY));
  } catch (e) {
    return null;
  }
}

function setUser(user) {
  sessionStorage.setItem(USER_KEY, JSON.stringify(user));
}

function logout() {
  sessionStorage.removeItem(USER_KEY);
  location.href = 'index.html';
}

// если пользователь не вошёл или у него другая роль, отправляем на страницу входа
function requireRole(role) {
  const user = getUser();
  if (!user || user.role !== role) {
    location.href = 'login.html';
    return null;
  }
  return user;
}


/* ---------- Небольшие помощники ---------- */

function el(id) {
  return document.getElementById(id);
}

function pad(n) {
  return n < 10 ? '0' + n : String(n);
}

// экранирование, чтобы данные из базы не ломали разметку
function esc(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// текущие дата и время в формате 2026-11-26T18:30
function nowISO() {
  const d = new Date();
  return todayISO() + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}

function todayISO() {
  const d = new Date();
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

function addDays(iso, days) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function daysBetween(from, to) {
  const ms = new Date(to + 'T00:00:00Z') - new Date(from + 'T00:00:00Z');
  return Math.round(ms / 86400000);
}

function fmtDate(iso) {
  if (!iso) return '';
  const parts = iso.slice(0, 10).split('-');
  return parts[2] + '.' + parts[1] + '.' + parts[0];
}

function fmtDateTime(iso) {
  return fmtDate(iso) + ' ' + iso.slice(11, 16);
}

// «Иванов Иван Петрович» -> «Иванов И. П.»
function shortName(fullName) {
  const parts = fullName.split(' ');
  if (parts.length < 3) return fullName;
  return parts[0] + ' ' + parts[1][0] + '. ' + parts[2][0] + '.';
}

const WEEKDAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];

// «2026-11-27» -> «пт, 27.11»
function fmtDay(iso) {
  const d = new Date(iso.slice(0, 10) + 'T00:00:00Z');
  return WEEKDAYS[d.getUTCDay()] + ', ' + iso.slice(8, 10) + '.' + iso.slice(5, 7);
}

// Фото сотрудника; если фото нет, показываем инициалы
function avatar(person, size) {
  const cls = 'ava ava-' + (size || 'm');
  if (person && person.photo) {
    return '<img class="' + cls + '" src="' + esc(person.photo) + '" alt="' + esc(person.full_name) + '">';
  }
  const letters = person ? person.full_name.split(' ').slice(0, 2).map(w => w[0]).join('') : '?';
  return '<span class="' + cls + ' ava-none">' + esc(letters) + '</span>';
}

// Уменьшает выбранную картинку и возвращает её как строку data:image (чтобы хранить в базе)
function resizeImage(file, maxSide) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Не удалось прочитать файл'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Это не картинка'));
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function money(sum) {
  return sum.toLocaleString('ru-RU') + ' ₽';
}

function byId(list, id) {
  return list.find(item => item.id === id) || null;
}

function nextId(list) {
  let max = 0;
  list.forEach(item => {
    if (item.id > max) max = item.id;
  });
  return max + 1;
}

function digits(text) {
  return String(text).replace(/\D/g, '');
}

// «89161234567» -> «+7 (916) 123-45-67»
function formatPhone(text) {
  const d = digits(text).slice(-10);
  return '+7 (' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6, 8) + '-' + d.slice(8, 10);
}

function validEmail(text) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text);
}

// Статус считаем по датам. В базе хранится только заморозка.
function statusOf(sub) {
  if (sub.status === 'заморожен') return 'заморожен';
  return sub.end_date < todayISO() ? 'истёк' : 'активен';
}

function badge(status) {
  let type = 'bad';
  if (status === 'активен') type = 'ok';
  if (status === 'заморожен') type = 'frz';
  return '<span class="badge badge-' + type + '">' + status + '</span>';
}

// Абонемент клиента, который показываем в таблицах:
// сначала активный, потом замороженный, потом последний по дате
function currentSub(db, clientId) {
  const subs = db.subscriptions
    .filter(sub => sub.client_id === clientId)
    .sort((a, b) => (a.end_date < b.end_date ? 1 : -1));

  return subs.find(sub => statusOf(sub) === 'активен')
    || subs.find(sub => statusOf(sub) === 'заморожен')
    || subs[0]
    || null;
}


/* ---------- Сообщения и окна ---------- */

// Показывает ошибки под полями формы. errors: { id поля: текст ошибки }.
// Возвращает true, если ошибки есть.
function showErrors(errors) {
  document.querySelectorAll('.field-error').forEach(box => {
    box.textContent = '';
  });
  document.querySelectorAll('input.invalid').forEach(input => {
    input.classList.remove('invalid');
  });

  const ids = Object.keys(errors);
  ids.forEach(id => {
    el(id).classList.add('invalid');
    el(id + '-err').textContent = errors[id];
  });

  if (ids.length) el(ids[0]).focus();
  return ids.length > 0;
}

// Если пользователь уже вошёл, формы входа и регистрации не показываем.
// Возвращает true, если пользователь уже авторизован.
function showIfAlreadyLoggedIn() {
  const user = getUser();
  if (!user) return false;

  el('auth-forms').classList.add('hidden');

  const box = el('auth-already');
  box.classList.remove('hidden');
  box.innerHTML = `
    <h1>Вы уже вошли</h1>
    <p>Вы вошли как <b>${esc(shortName(user.name))}</b> (${ROLE_NAMES[user.role]}).</p>
    <p class="hint">Чтобы войти под другим именем или зарегистрироваться, сначала выйдите из личного кабинета.</p>
    <a class="btn" href="${user.role}.html">Перейти в кабинет</a>
    <button type="button" class="btn btn-line" id="already-logout">Выйти</button>
  `;
  el('already-logout').onclick = logout;
  return true;
}


function toast(message, isError) {
  const box = document.createElement('div');
  box.className = 'toast' + (isError ? ' toast-err' : '');
  box.textContent = message;
  document.body.appendChild(box);

  setTimeout(() => box.remove(), 3200);
}

// Окно с формой. onSubmit возвращает текст ошибки или ничего, если всё хорошо.
function openForm(title, fieldsHTML, onSubmit, okText) {
  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.innerHTML = `
    <form class="modal" novalidate>
      <h2>${esc(title)}</h2>
      ${fieldsHTML}
      <div class="form-err"></div>
      <div class="modal-btns">
        <button type="button" class="btn btn-line" data-close>Отмена</button>
        <button type="submit" class="btn">${okText || 'Сохранить'}</button>
      </div>
    </form>
  `;
  document.body.appendChild(overlay);

  const form = overlay.querySelector('form');
  const close = () => overlay.remove();

  overlay.querySelector('[data-close]').onclick = close;
  overlay.addEventListener('mousedown', event => {
    if (event.target === overlay) close();
  });

  form.onsubmit = event => {
    event.preventDefault();
    const error = onSubmit(form);
    if (error) {
      form.querySelector('.form-err').textContent = error;
      return;
    }
    close();
  };

  const firstField = form.querySelector('input, select');
  if (firstField) firstField.focus();
}

// Вкладки кабинета: раздел выбирается по адресу страницы (#clients, #subs и т.д.)
function initTabs(defaultName) {
  function show() {
    let name = location.hash.replace('#', '') || defaultName;
    if (!el('sec-' + name)) name = defaultName;

    document.querySelectorAll('.sec').forEach(section => {
      section.classList.toggle('on', section.id === 'sec-' + name);
    });
    document.querySelectorAll('#tabs a').forEach(tab => {
      tab.classList.toggle('on', tab.getAttribute('data-sec') === name);
    });
  }

  window.addEventListener('hashchange', show);
  show();
}


/* ---------- Общая часть всех страниц ---------- */

function initPage() {
  const menuBtn = el('menu-btn');
  const nav = el('nav');
  if (menuBtn && nav) {
    menuBtn.onclick = () => nav.classList.toggle('open');
    nav.addEventListener('click', event => {
      if (event.target.tagName === 'A') nav.classList.remove('open');
    });
  }

  const user = getUser();

  const loginLink = el('login-link');
  if (loginLink && user) {
    loginLink.textContent = 'Личный кабинет';
    loginLink.href = user.role + '.html';
  }

  const registerLink = el('register-link');
  if (registerLink && user) {
    registerLink.style.display = 'none';
  }

  const userName = el('user-name');
  if (userName && user) {
    userName.innerHTML = '<b>' + esc(shortName(user.name)) + '</b> · ' + ROLE_NAMES[user.role];
  }

  const logoutBtn = el('logout-btn');
  if (logoutBtn) logoutBtn.onclick = logout;

  const resetLink = el('reset-link');
  if (resetLink) {
    resetLink.onclick = event => {
      event.preventDefault();
      if (confirm('Вернуть исходные тестовые данные? Все изменения будут потеряны.')) {
        resetDB();
      }
    };
  }
}

initPage();
