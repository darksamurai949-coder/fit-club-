// Личный кабинет клиента

const me = requireRole('client');
let db = null;
let client = null;

if (me) {
  start();
}

async function start() {
  db = await loadDB();
  if (!db) return;

  client = byId(db.clients, me.id);
  if (!client) {
    // клиента удалили из базы
    logout();
    return;
  }
  render();
}

function typeName(typeId) {
  const type = byId(db.subscription_types, typeId);
  return type ? type.name : '?';
}

function render() {
  showClientData();
  showCurrentSub();
  showSubsHistory();
  showVisits();
}

function showClientData() {
  el('card-data').innerHTML = `
    <h3>Мои данные</h3>
    <div class="big">${esc(client.full_name)}</div>
    <p>Дата рождения: ${fmtDate(client.birth_date)}</p>
    <p>Телефон: ${esc(client.phone)}</p>
    <p>Email: ${esc(client.email)}</p>
    <button class="btn btn-line" id="edit-btn">Изменить контакты</button>
  `;
  el('edit-btn').onclick = editContacts;
}

function showCurrentSub() {
  const sub = currentSub(db, client.id);

  if (!sub) {
    el('card-sub').innerHTML = `
      <h3>Текущий абонемент</h3>
      <div class="big">Абонемента нет</div>
      <p class="muted">Оформить абонемент можно на ресепшене клуба.</p>
    `;
    return;
  }

  const status = statusOf(sub);
  let html = `
    <h3>Текущий абонемент</h3>
    <div class="big">${esc(typeName(sub.type_id))}${badge(status)}</div>
    <p>Действует: ${fmtDate(sub.start_date)} – ${fmtDate(sub.end_date)}</p>
  `;

  if (status === 'активен') {
    const daysLeft = daysBetween(todayISO(), sub.end_date);
    html += `<p>Осталось дней: <b>${daysLeft}</b></p>`;

    // полоса показывает, сколько срока уже прошло
    const total = daysBetween(sub.start_date, sub.end_date);
    if (total > 0) {
      const passed = daysBetween(sub.start_date, todayISO());
      const percent = Math.max(0, Math.min(100, Math.round(passed / total * 100)));
      html += `<div class="bar"><i style="width: ${percent}%"></i></div>`;
    }
  } else if (status === 'заморожен') {
    html += '<p class="muted">Абонемент заморожен. Чтобы возобновить его, обратитесь к администратору.</p>';
  } else {
    html += '<p class="muted">Срок действия закончился. Продлить абонемент можно на ресепшене.</p>';
  }

  el('card-sub').innerHTML = html;
}

function showSubsHistory() {
  const subs = db.subscriptions
    .filter(sub => sub.client_id === client.id)
    .sort((a, b) => (a.start_date < b.start_date ? 1 : -1));

  let rows = '';
  subs.forEach(sub => {
    rows += `
      <tr>
        <td data-label="Тип">${esc(typeName(sub.type_id))}</td>
        <td data-label="Начало">${fmtDate(sub.start_date)}</td>
        <td data-label="Окончание">${fmtDate(sub.end_date)}</td>
        <td data-label="Статус">${badge(statusOf(sub))}</td>
      </tr>
    `;
  });

  document.querySelector('#my-subs tbody').innerHTML = rows
    || '<tr><td colspan="4" class="empty">Абонементов пока нет</td></tr>';
}

function showVisits() {
  const visits = db.visits
    .filter(visit => visit.client_id === client.id)
    .sort((a, b) => (a.visit_datetime < b.visit_datetime ? 1 : -1));

  el('visits-title').textContent = 'История посещений (всего ' + visits.length + ')';

  let rows = '';
  visits.slice(0, 15).forEach(visit => {
    rows += `
      <tr>
        <td data-label="Дата">${fmtDate(visit.visit_datetime)}</td>
        <td data-label="Время">${visit.visit_datetime.slice(11, 16)}</td>
      </tr>
    `;
  });

  document.querySelector('#my-visits tbody').innerHTML = rows
    || '<tr><td colspan="2" class="empty">Посещений пока нет</td></tr>';
}

function editContacts() {
  const fields = `
    <label>Телефон</label>
    <input name="phone" type="tel" value="${esc(client.phone)}">
    <label>Email</label>
    <input name="email" type="email" value="${esc(client.email)}">
  `;

  openForm('Контактные данные', fields, form => {
    const phone = form.elements['phone'].value.trim();
    const email = form.elements['email'].value.trim();

    if (digits(phone).length < 10) return 'Введите телефон полностью';
    if (!validEmail(email)) return 'Введите корректный email';

    const phoneTaken = db.clients.some(item => {
      return item.id !== client.id && digits(item.phone).slice(-10) === digits(phone).slice(-10);
    });
    if (phoneTaken) return 'Этот телефон уже указан у другого клиента';

    client.phone = formatPhone(phone);
    client.email = email;
    saveDB(db);
    render();
    toast('Контактные данные сохранены');
  });
}
