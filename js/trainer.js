// Кабинет тренера

const me = requireRole('trainer');
let db = null;
let panel = null;

if (me) {
  start();
}

async function start() {
  db = await loadDB();
  if (!db) return;

  initTabs('schedule');
  el('v-date').value = todayISO();

  el('client-q').oninput = showClients;
  el('v-date').onchange = showVisits;
  el('client-table').onclick = event => {
    const button = event.target.closest('button[data-id]');
    if (button) markVisit(Number(button.getAttribute('data-id')));
  };

  showProfile();
  panel = initSchedulePanel({
    root: 'schedule-root',
    db: db,
    me: me,
    mode: 'trainer',
    changed: message => {
      saveDB(db);
      render();
      toast(message);
    }
  });

  render();
}

function showProfile() {
  const person = byId(db.staff, me.id);
  if (!person) return;
  el('profile').innerHTML = `
    ${avatar(person, 'l')}
    <div>
      <h2>${esc(person.full_name)}</h2>
      <p class="muted">${esc(person.specialization || 'Тренер клуба')}</p>
    </div>
  `;
}

function render() {
  if (panel) panel.render();
  showStats();
  showClients();
  showVisits();
}

function byName(a, b) {
  return a.full_name.localeCompare(b.full_name, 'ru');
}

function typeName(typeId) {
  const type = byId(db.subscription_types, typeId);
  return type ? type.name : '?';
}

function staffName(id) {
  const person = byId(db.staff, id);
  return person ? shortName(person.full_name) : '?';
}

function showStats() {
  const today = todayISO();
  let visitsToday = 0;
  let myVisits = 0;
  let activeClients = 0;

  db.visits.forEach(visit => {
    if (visit.visit_datetime.slice(0, 10) !== today) return;
    visitsToday++;
    if (visit.staff_id === me.id) myVisits++;
  });

  db.clients.forEach(client => {
    const sub = currentSub(db, client.id);
    if (sub && statusOf(sub) === 'активен') activeClients++;
  });

  const myTrainingsToday = db.trainings.filter(t => {
    return t.trainer_id === me.id && t.status !== 'отменена' && t.start.slice(0, 10) === today;
  }).length;

  el('trainer-stats').innerHTML = `
    <div class="stat"><b>${myTrainingsToday}</b><span>моих тренировок сегодня</span></div>
    <div class="stat"><b>${visitsToday}</b><span>посещений сегодня</span></div>
    <div class="stat"><b>${myVisits}</b><span>из них отметил я</span></div>
    <div class="stat"><b>${activeClients}</b><span>клиентов с действующим абонементом</span></div>
  `;
}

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
        <td data-label="Абонемент">${subText}</td>
        <td data-label="Действует до">${sub ? fmtDate(sub.end_date) : '—'}</td>
        <td class="act">
          <button class="btn btn-sm" data-id="${client.id}">Отметить посещение</button>
        </td>
      </tr>
    `;
  });

  document.querySelector('#client-table tbody').innerHTML = rows
    || '<tr><td colspan="5" class="empty">Клиенты не найдены</td></tr>';
}

// Отметка посещения: проверяем абонемент и записываем посещение в журнал
function markVisit(clientId) {
  const client = byId(db.clients, clientId);
  const sub = currentSub(db, clientId);

  if (!sub) {
    toast('У клиента нет абонемента', true);
    return;
  }

  const status = statusOf(sub);
  if (status === 'заморожен') {
    toast('Абонемент клиента заморожен', true);
    return;
  }
  if (status === 'истёк') {
    toast('Абонемент истёк ' + fmtDate(sub.end_date), true);
    return;
  }

  const today = todayISO();
  const alreadyMarked = db.visits.some(visit => {
    return visit.client_id === clientId && visit.visit_datetime.slice(0, 10) === today;
  });
  if (alreadyMarked && !confirm('Сегодня посещение этого клиента уже отмечено. Отметить ещё раз?')) {
    return;
  }

  const now = new Date();
  db.visits.push({
    id: nextId(db.visits),
    client_id: clientId,
    staff_id: me.id,
    visit_datetime: today + 'T' + pad(now.getHours()) + ':' + pad(now.getMinutes())
  });

  saveDB(db);
  render();
  toast('Посещение отмечено: ' + shortName(client.full_name));
}

function showVisits() {
  const date = el('v-date').value;

  const visits = db.visits
    .filter(visit => !date || visit.visit_datetime.slice(0, 10) === date)
    .sort((a, b) => (a.visit_datetime < b.visit_datetime ? 1 : -1));

  let rows = '';
  visits.forEach(visit => {
    const client = byId(db.clients, visit.client_id);
    const sub = currentSub(db, visit.client_id);
    const subText = sub ? esc(typeName(sub.type_id)) + badge(statusOf(sub)) : '—';

    const training = visit.training_id ? byId(db.trainings, visit.training_id) : null;

    rows += `
      <tr>
        <td data-label="Время">${visit.visit_datetime.slice(11, 16)}</td>
        <td data-label="Клиент">${esc(client ? client.full_name : '?')}</td>
        <td data-label="Занятие">${training ? esc(training.title) : '<span class="muted">Посещение зала</span>'}</td>
        <td data-label="Абонемент">${subText}</td>
        <td data-label="Отметил">${esc(staffName(visit.staff_id))}</td>
      </tr>
    `;
  });

  document.querySelector('#visit-table tbody').innerHTML = rows
    || '<tr><td colspan="5" class="empty">За эту дату посещений нет</td></tr>';
}
