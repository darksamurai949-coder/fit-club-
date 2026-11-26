// Кабинет администратора

const me = requireRole('admin');
let db = null;
let panel = null;

if (me) {
  start();
}

async function start() {
  db = await loadDB();
  if (!db) return;

  initTabs('clients');

  // значения фильтров по умолчанию
  el('v-to').value = todayISO();
  el('r-from').value = todayISO().slice(0, 4) + '-01-01';
  el('r-to').value = todayISO();

  // клиенты
  el('client-q').oninput = showClients;
  el('client-add').onclick = () => clientForm(null);
  el('client-table').onclick = event => {
    const button = event.target.closest('button[data-act]');
    if (!button) return;

    const client = byId(db.clients, Number(button.getAttribute('data-id')));
    if (button.getAttribute('data-act') === 'edit') {
      clientForm(client);
    } else {
      deleteClient(client);
    }
  };

  // абонементы
  el('sub-add').onclick = subForm;
  el('sub-st').onchange = showSubs;
  el('sub-table').onclick = event => {
    const button = event.target.closest('button[data-act]');
    if (!button) return;

    const sub = byId(db.subscriptions, Number(button.getAttribute('data-id')));
    const action = button.getAttribute('data-act');

    if (action === 'extend') {
      extendSub(sub);
    } else if (action === 'freeze') {
      sub.status = 'заморожен';
      afterChange('Абонемент заморожен');
    } else if (action === 'unfreeze') {
      sub.status = 'активен';
      afterChange('Абонемент разморожен');
    }
  };

  // посещения и отчёты
  ['v-from', 'v-to', 'v-client'].forEach(id => {
    el(id).onchange = showVisits;
  });
  ['r-from', 'r-to'].forEach(id => {
    el(id).onchange = showReports;
  });

  // сотрудники
  el('staff-add').onclick = () => staffForm(null);
  el('staff-table').onclick = event => {
    const button = event.target.closest('button[data-act]');
    if (!button) return;

    const person = byId(db.staff, Number(button.getAttribute('data-id')));
    if (button.getAttribute('data-act') === 'edit') {
      staffForm(person);
    } else {
      deleteStaff(person);
    }
  };

  panel = initSchedulePanel({
    root: 'schedule-root',
    db: db,
    me: me,
    mode: 'admin',
    changed: message => afterChange(message)
  });

  renderAll();
}

function renderAll() {
  if (panel) panel.render();
  fillClientSelect();
  showClients();
  showSubs();
  showVisits();
  showReports();
  showStaff();
}

// сохраняем базу, обновляем все таблицы и показываем сообщение
function afterChange(message) {
  saveDB(db);
  renderAll();
  toast(message);
}

function byName(a, b) {
  return a.full_name.localeCompare(b.full_name, 'ru');
}

function typeName(typeId) {
  const type = byId(db.subscription_types, typeId);
  return type ? type.name : '?';
}

function clientName(clientId) {
  const client = byId(db.clients, clientId);
  return client ? client.full_name : '?';
}

function staffName(staffId) {
  if (!staffId) return 'онлайн';   // абонемент оформил сам клиент на сайте
  const person = byId(db.staff, staffId);
  return person ? shortName(person.full_name) : '?';
}

function emptyRow(columns, text) {
  return `<tr><td colspan="${columns}" class="empty">${text}</td></tr>`;
}

// список клиентов в фильтре журнала посещений
function fillClientSelect() {
  const select = el('v-client');
  const selected = select.value;

  let options = '<option value="">Все клиенты</option>';
  db.clients.slice().sort(byName).forEach(client => {
    options += `<option value="${client.id}">${esc(client.full_name)}</option>`;
  });

  select.innerHTML = options;
  select.value = selected;
}


/* ---------- Клиенты ---------- */

function showClients() {
  const query = el('client-q').value.trim().toLowerCase();
  const queryDigits = digits(query);

  const clients = db.clients
    .filter(client => {
      if (!query) return true;
      const nameMatch = client.full_name.toLowerCase().includes(query);
      const phoneMatch = queryDigits && digits(client.phone).includes(queryDigits);
      return nameMatch || phoneMatch;
    })
    .sort(byName);

  let rows = '';
  clients.forEach(client => {
    const sub = currentSub(db, client.id);
    const subText = sub ? esc(typeName(sub.type_id)) + badge(statusOf(sub)) : '<span class="muted">нет</span>';

    rows += `
      <tr>
        <td data-label="ФИО">${esc(client.full_name)}</td>
        <td data-label="Телефон">${esc(client.phone)}</td>
        <td data-label="Email">${esc(client.email)}</td>
        <td data-label="Абонемент">${subText}</td>
        <td data-label="Действует до">${sub ? fmtDate(sub.end_date) : '—'}</td>
        <td class="act">
          <button class="lnk" data-act="edit" data-id="${client.id}">Изменить</button>
          <button class="lnk lnk-del" data-act="del" data-id="${client.id}">Удалить</button>
        </td>
      </tr>
    `;
  });

  document.querySelector('#client-table tbody').innerHTML = rows || emptyRow(6, 'Клиенты не найдены');
}

// Форма добавления и изменения клиента (client = null, если клиент новый)
function clientForm(client) {
  const isNew = !client;
  const values = client || { full_name: '', birth_date: '', phone: '', email: '' };

  const fields = `
    <label>ФИО</label>
    <input name="full_name" value="${esc(values.full_name)}">
    <label>Дата рождения</label>
    <input name="birth_date" type="date" value="${values.birth_date}">
    <label>Телефон</label>
    <input name="phone" type="tel" value="${esc(values.phone)}" placeholder="+7 (___) ___-__-__">
    <label>Email</label>
    <input name="email" type="email" value="${esc(values.email)}">
    <label>${isNew ? 'Пароль для входа в кабинет' : 'Новый пароль (если менять не нужно, оставьте пустым)'}</label>
    <input name="pass" type="password" autocomplete="new-password">
  `;

  openForm(isNew ? 'Новый клиент' : 'Данные клиента', fields, form => {
    const name = form.elements['full_name'].value.trim().replace(/\s+/g, ' ');
    const birth = form.elements['birth_date'].value;
    const phone = form.elements['phone'].value.trim();
    const email = form.elements['email'].value.trim();
    const password = form.elements['pass'].value;

    if (name.split(' ').length < 2) return 'Введите фамилию и имя';
    if (!birth || birth > todayISO()) return 'Укажите корректную дату рождения';
    if (digits(phone).length < 10) return 'Введите телефон полностью';
    if (!validEmail(email)) return 'Введите корректный email';

    // по телефону и дате рождения клиент входит в кабинет, поэтому телефоны не повторяем
    const phoneTaken = db.clients.some(item => {
      return item.id !== values.id && digits(item.phone).slice(-10) === digits(phone).slice(-10);
    });
    if (phoneTaken) return 'Клиент с таким телефоном уже есть';
    if ((isNew || password) && password.length < 6) return 'Пароль должен быть не короче 6 символов';

    if (isNew) {
      db.clients.push({
        id: nextId(db.clients),
        full_name: name,
        birth_date: birth,
        phone: formatPhone(phone),
        email: email,
        password_hash: sha256(password)
      });
    } else {
      client.full_name = name;
      client.birth_date = birth;
      client.phone = formatPhone(phone);
      client.email = email;
      if (password) client.password_hash = sha256(password);
    }

    afterChange(isNew ? 'Клиент добавлен' : 'Данные клиента сохранены');
  });
}

function deleteClient(client) {
  const question = 'Удалить клиента «' + client.full_name + '»? Его абонементы и посещения тоже будут удалены.';
  if (!confirm(question)) return;

  db.clients = db.clients.filter(item => item.id !== client.id);
  db.subscriptions = db.subscriptions.filter(item => item.client_id !== client.id);
  db.visits = db.visits.filter(item => item.client_id !== client.id);
  db.bookings = db.bookings.filter(item => item.client_id !== client.id);

  afterChange('Клиент удалён');
}


/* ---------- Абонементы ---------- */

function showSubs() {
  const status = el('sub-st').value;

  const subs = db.subscriptions
    .filter(sub => !status || statusOf(sub) === status)
    .sort((a, b) => {
      if (a.start_date === b.start_date) return b.id - a.id;
      return a.start_date < b.start_date ? 1 : -1;
    });

  let rows = '';
  subs.forEach(sub => {
    const type = byId(db.subscription_types, sub.type_id);
    const subStatus = statusOf(sub);
    const canExtend = type && type.duration_days > 1;

    // кнопки зависят от статуса абонемента
    let buttons = '';
    if (subStatus === 'заморожен') {
      buttons = `<button class="lnk" data-act="unfreeze" data-id="${sub.id}">Разморозить</button>`;
    } else if (canExtend) {
      buttons = `<button class="lnk" data-act="extend" data-id="${sub.id}">Продлить</button>`;
      if (subStatus === 'активен') {
        buttons += `<button class="lnk" data-act="freeze" data-id="${sub.id}">Заморозить</button>`;
      }
    }

    rows += `
      <tr>
        <td data-label="Клиент">${esc(clientName(sub.client_id))}</td>
        <td data-label="Тип">${esc(typeName(sub.type_id))}</td>
        <td data-label="Начало">${fmtDate(sub.start_date)}</td>
        <td data-label="Окончание">${fmtDate(sub.end_date)}</td>
        <td data-label="Статус">${badge(subStatus)}</td>
        <td data-label="Оформил">${esc(staffName(sub.staff_id))}</td>
        <td class="act">${buttons}</td>
      </tr>
    `;
  });

  document.querySelector('#sub-table tbody').innerHTML = rows || emptyRow(7, 'Абонементы не найдены');
}

function subForm() {
  let clientOptions = '<option value="">— выберите клиента —</option>';
  db.clients.slice().sort(byName).forEach(client => {
    clientOptions += `<option value="${client.id}">${esc(client.full_name)}</option>`;
  });

  let typeOptions = '';
  db.subscription_types.forEach(type => {
    typeOptions += `<option value="${type.id}">${esc(type.name)} — ${money(type.price)}</option>`;
  });

  const fields = `
    <label>Клиент</label>
    <select name="client">${clientOptions}</select>
    <label>Тип абонемента</label>
    <select name="type">${typeOptions}</select>
    <label>Дата начала</label>
    <input name="start" type="date" value="${todayISO()}">
  `;

  openForm('Оформление абонемента', fields, form => {
    const clientId = Number(form.elements['client'].value);
    const type = byId(db.subscription_types, Number(form.elements['type'].value));
    const start = form.elements['start'].value;

    if (!clientId) return 'Выберите клиента';
    if (!start) return 'Укажите дату начала';

    // второй действующий абонемент не оформляем, для этого есть «Продлить»
    if (type.duration_days > 1) {
      const hasActive = db.subscriptions.some(sub => {
        const subType = byId(db.subscription_types, sub.type_id);
        const status = statusOf(sub);
        return sub.client_id === clientId && subType.duration_days > 1
          && (status === 'активен' || status === 'заморожен');
      });
      if (hasActive) return 'У клиента уже есть действующий абонемент. Используйте «Продлить».';
    }

    const end = type.duration_days === 1 ? start : addDays(start, type.duration_days);
    db.subscriptions.push({
      id: nextId(db.subscriptions),
      client_id: clientId,
      type_id: type.id,
      staff_id: me.id,
      start_date: start,
      end_date: end,
      status: 'активен'
    });

    afterChange('Абонемент оформлен до ' + fmtDate(end));
  }, 'Оформить');
}

function extendSub(sub) {
  if (sub.status === 'заморожен') {
    toast('Сначала разморозьте абонемент', true);
    return;
  }

  const type = byId(db.subscription_types, sub.type_id);

  // если абонемент уже истёк, считаем срок от сегодняшнего дня
  const from = statusOf(sub) === 'истёк' ? todayISO() : sub.end_date;
  const newEnd = addDays(from, type.duration_days);

  const question = 'Продлить абонемент клиента «' + clientName(sub.client_id) + '» до ' + fmtDate(newEnd) + '?';
  if (!confirm(question)) return;

  sub.end_date = newEnd;
  sub.status = 'активен';
  afterChange('Абонемент продлён до ' + fmtDate(newEnd));
}


/* ---------- Посещения ---------- */

function showVisits() {
  const from = el('v-from').value;
  const to = el('v-to').value;
  const clientId = Number(el('v-client').value);

  const visits = db.visits
    .filter(visit => {
      const date = visit.visit_datetime.slice(0, 10);
      return (!from || date >= from) && (!to || date <= to) && (!clientId || visit.client_id === clientId);
    })
    .sort((a, b) => (a.visit_datetime < b.visit_datetime ? 1 : -1));

  let rows = '';
  visits.forEach(visit => {
    const training = visit.training_id ? byId(db.trainings, visit.training_id) : null;

    rows += `
      <tr>
        <td data-label="Дата и время">${fmtDateTime(visit.visit_datetime)}</td>
        <td data-label="Клиент">${esc(clientName(visit.client_id))}</td>
        <td data-label="Занятие">${training ? esc(training.title) : '<span class="muted">Посещение зала</span>'}</td>
        <td data-label="Отметил">${esc(staffName(visit.staff_id))}</td>
      </tr>
    `;
  });

  document.querySelector('#visit-table tbody').innerHTML = rows || emptyRow(4, 'Посещений за выбранный период нет');
}


/* ---------- Отчёты ---------- */

function showReports() {
  const today = todayISO();

  // общие цифры
  let active = 0;
  let frozen = 0;
  db.subscriptions.forEach(sub => {
    const status = statusOf(sub);
    if (status === 'активен') active++;
    if (status === 'заморожен') frozen++;
  });
  const visitsToday = db.visits.filter(visit => visit.visit_datetime.slice(0, 10) === today).length;

  el('report-stats').innerHTML = `
    <div class="stat"><b>${db.clients.length}</b><span>клиентов в базе</span></div>
    <div class="stat"><b>${active}</b><span>действующих абонементов</span></div>
    <div class="stat"><b>${frozen}</b><span>заморожено</span></div>
    <div class="stat"><b>${visitsToday}</b><span>посещений сегодня</span></div>
  `;

  showSales();
  showSoonEnding();
}

// проданные абонементы за период (дата продажи = дата начала абонемента)
function showSales() {
  const from = el('r-from').value;
  const to = el('r-to').value;

  let rows = '';
  let totalCount = 0;
  let totalSum = 0;

  db.subscription_types.forEach(type => {
    const count = db.subscriptions.filter(sub => {
      return sub.type_id === type.id && (!from || sub.start_date >= from) && (!to || sub.start_date <= to);
    }).length;

    totalCount += count;
    totalSum += count * type.price;

    rows += `
      <tr>
        <td data-label="Тип абонемента">${esc(type.name)}</td>
        <td class="num" data-label="Продано, шт.">${count}</td>
        <td class="num" data-label="Сумма">${money(count * type.price)}</td>
      </tr>
    `;
  });

  document.querySelector('#sales-table tbody').innerHTML = rows;
  document.querySelector('#sales-table tfoot').innerHTML = `
    <tr>
      <td>Итого</td>
      <td class="num" data-label="Продано, шт.">${totalCount}</td>
      <td class="num" data-label="Сумма">${money(totalSum)}</td>
    </tr>
  `;
}

// абонементы, которые закончатся в ближайшие 7 дней
function showSoonEnding() {
  const today = todayISO();
  const limit = addDays(today, 7);

  const subs = db.subscriptions
    .filter(sub => {
      const type = byId(db.subscription_types, sub.type_id);
      return type.duration_days > 1 && statusOf(sub) === 'активен' && sub.end_date <= limit;
    })
    .sort((a, b) => (a.end_date < b.end_date ? -1 : 1));

  let rows = '';
  subs.forEach(sub => {
    const client = byId(db.clients, sub.client_id);
    const daysLeft = daysBetween(today, sub.end_date);
    const when = daysLeft === 0 ? 'сегодня' : 'через ' + daysLeft + ' дн.';

    rows += `
      <tr>
        <td data-label="Клиент">${esc(client.full_name)}</td>
        <td data-label="Телефон">${esc(client.phone)}</td>
        <td data-label="Тип">${esc(typeName(sub.type_id))}</td>
        <td data-label="Заканчивается">${fmtDate(sub.end_date)} (${when})</td>
      </tr>
    `;
  });

  document.querySelector('#soon-table tbody').innerHTML = rows || emptyRow(4, 'Таких абонементов нет');
}


/* ---------- Сотрудники ---------- */

function showStaff() {
  let rows = '';

  db.staff.slice().sort(byName).forEach(person => {
    // свою учётную запись удалить нельзя
    const deleteButton = person.id === me.id
      ? ''
      : `<button class="lnk lnk-del" data-act="del" data-id="${person.id}">Удалить</button>`;

    rows += `
      <tr>
        <td data-label="ФИО"><span class="who">${avatar(person, 's')} ${esc(person.full_name)}</span></td>
        <td data-label="Логин">${esc(person.login)}</td>
        <td data-label="Роль">${esc(person.role)}</td>
        <td data-label="Специализация">${person.role === 'тренер' ? esc(person.specialization || '—') : '—'}</td>
        <td class="act">
          <button class="lnk" data-act="edit" data-id="${person.id}">Изменить</button>
          ${deleteButton}
        </td>
      </tr>
    `;
  });

  document.querySelector('#staff-table tbody').innerHTML = rows;
}

function staffForm(person) {
  const isNew = !person;
  const values = person || { full_name: '', login: '', role: 'тренер', specialization: '', photo: '' };
  const isSelf = person && person.id === me.id;

  const passwordLabel = isNew ? 'Пароль' : 'Новый пароль (если менять не нужно, оставьте пустым)';

  const fields = `
    <label>ФИО</label>
    <input name="full_name" value="${esc(values.full_name)}">
    <label>Логин</label>
    <input name="login" value="${esc(values.login)}" autocomplete="off">
    <label>Роль</label>
    <select name="role" ${isSelf ? 'disabled' : ''}>
      <option ${values.role === 'администратор' ? 'selected' : ''}>администратор</option>
      <option ${values.role === 'тренер' ? 'selected' : ''}>тренер</option>
    </select>
    <label>Специализация (для тренера)</label>
    <input name="specialization" value="${esc(values.specialization || '')}" placeholder="Например: силовые тренировки">
    <label>Фото</label>
    <div class="photo-pick">
      <span id="photo-preview">${avatar(values, 'm')}</span>
      <input name="photo" type="file" accept="image/*">
    </div>
    ${values.photo ? '<label class="chk"><input name="rm_photo" type="checkbox"> Удалить фото</label>' : ''}
    <label>${passwordLabel}</label>
    <input name="pass" type="password" autocomplete="new-password">
  `;

  // выбранное фото уменьшается и хранится в базе
  let newPhoto = null;

  openForm(isNew ? 'Новый сотрудник' : 'Данные сотрудника', fields, form => {
    const name = form.elements['full_name'].value.trim().replace(/\s+/g, ' ');
    const login = form.elements['login'].value.trim();
    const role = form.elements['role'].value;
    const specialization = form.elements['specialization'].value.trim();
    const password = form.elements['pass'].value;
    const removePhoto = form.elements['rm_photo'] && form.elements['rm_photo'].checked;

    if (name.split(' ').length < 2) return 'Введите фамилию и имя';
    if (!/^[A-Za-z0-9_]{3,20}$/.test(login)) return 'Логин: 3–20 латинских букв, цифр или _';

    const loginTaken = db.staff.some(item => item.id !== values.id && item.login === login);
    if (loginTaken) return 'Такой логин уже занят';

    if ((isNew || password) && password.length < 6) return 'Пароль должен быть не короче 6 символов';

    const photo = newPhoto || (removePhoto ? '' : values.photo || '');

    if (isNew) {
      db.staff.push({
        id: nextId(db.staff),
        full_name: name,
        login: login,
        password_hash: sha256(password),
        role: role,
        photo: photo,
        specialization: specialization
      });
    } else {
      person.full_name = name;
      person.login = login;
      person.role = role;
      person.photo = photo;
      person.specialization = specialization;
      if (password) person.password_hash = sha256(password);
    }

    afterChange(isNew ? 'Сотрудник добавлен' : 'Данные сотрудника сохранены');
  });

  const form = document.querySelector('.overlay form');
  form.elements['photo'].onchange = async () => {
    const file = form.elements['photo'].files[0];
    if (!file) return;
    try {
      newPhoto = await resizeImage(file, 500);
      el('photo-preview').innerHTML = '<img class="ava ava-m" src="' + newPhoto + '" alt="">';
    } catch (e) {
      newPhoto = null;
      form.querySelector('.form-err').textContent = e.message;
    }
  };
}

function deleteStaff(person) {
  // сотрудника, на которого ссылаются абонементы или посещения, удалять нельзя
  const hasRecords = db.subscriptions.some(sub => sub.staff_id === person.id)
    || db.visits.some(visit => visit.staff_id === person.id)
    || db.trainings.some(t => t.trainer_id === person.id);

  if (hasRecords) {
    toast('Нельзя удалить: у сотрудника есть абонементы, посещения или тренировки', true);
    return;
  }
  if (!confirm('Удалить сотрудника «' + person.full_name + '»?')) return;

  db.staff = db.staff.filter(item => item.id !== person.id);
  afterChange('Сотрудник удалён');
}
