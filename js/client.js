// Личный кабинет клиента

const me = requireRole('client');
let db = null;
let client = null;
let trainerFilter = 0;   // 0 — все тренеры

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

  initTabs('main');

  el('s-from').value = todayISO();
  el('s-to').value = addDays(todayISO(), 14);
  el('s-from').onchange = showSchedule;
  el('s-to').onchange = showSchedule;

  el('trainer-cards').onclick = event => {
    const card = event.target.closest('[data-trainer]');
    if (!card) return;
    trainerFilter = Number(card.getAttribute('data-trainer'));
    showTrainerCards();
    showSchedule();
  };

  el('schedule-list').onclick = event => {
    const button = event.target.closest('button[data-act]');
    if (!button) return;
    const id = Number(button.getAttribute('data-id'));
    if (button.getAttribute('data-act') === 'book') bookTraining(byId(db.trainings, id));
    else cancelMyBooking(byId(db.bookings, id));
  };

  el('up-table').onclick = event => {
    const button = event.target.closest('button[data-id]');
    if (button) cancelMyBooking(byId(db.bookings, Number(button.getAttribute('data-id'))));
  };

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
  showSubWarning();
  showTrainerCards();
  showSchedule();
  showBookings();
}

function save(message) {
  saveDB(db);
  render();
  if (message) toast(message);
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
  let html;

  if (!sub) {
    html = `
      <h3>Текущий абонемент</h3>
      <div class="big">Абонемента нет</div>
      <p class="muted">Оформите абонемент, чтобы записываться на тренировки.</p>
    `;
  } else {
    const status = statusOf(sub);
    html = `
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
      html += '<p class="muted">Срок действия закончился. Оформите новый абонемент.</p>';
    }
  }

  html += `<button class="btn" id="buy-btn">${sub && statusOf(sub) === 'активен' ? 'Продлить / оформить абонемент' : 'Оформить абонемент'}</button>`;
  el('card-sub').innerHTML = html;
  el('buy-btn').onclick = buyForm;
}

// Действующий абонемент на несколько дней (активный или замороженный)
function liveLongSub() {
  return db.subscriptions.find(sub => {
    const type = byId(db.subscription_types, sub.type_id);
    const status = statusOf(sub);
    return sub.client_id === client.id && type && type.duration_days > 1
      && (status === 'активен' || status === 'заморожен');
  }) || null;
}

// Оформление абонемента самим клиентом
function buyForm() {
  const live = liveLongSub();

  let typeOptions = '';
  db.subscription_types.forEach(type => {
    typeOptions += `<option value="${type.id}">${esc(type.name)} — ${money(type.price)}</option>`;
  });

  let note = '';
  if (live && statusOf(live) === 'заморожен') {
    note = '<p class="muted">Ваш абонемент заморожен. Чтобы возобновить его, обратитесь к администратору.</p>';
  } else if (live) {
    note = `<p class="muted">У вас уже есть абонемент до ${fmtDate(live.end_date)}. Многодневный абонемент будет продлён, а не оформлен заново.</p>`;
  }

  const fields = `
    ${note}
    <label>Тип абонемента</label>
    <select name="type">${typeOptions}</select>
    <label>Дата начала</label>
    <input name="start" type="date" value="${todayISO()}" min="${todayISO()}">
    <div class="pay-box" id="pay-info"></div>
  `;

  openForm('Оформление абонемента', fields, form => {
    const type = byId(db.subscription_types, Number(form.elements['type'].value));
    const start = form.elements['start'].value;

    if (!start || start < todayISO()) return 'Укажите дату начала не раньше сегодняшней';

    if (type.duration_days > 1) {
      if (live && statusOf(live) === 'заморожен') return 'Абонемент заморожен. Обратитесь к администратору.';
      if (live) {
        // продлеваем действующий абонемент
        const newEnd = addDays(live.end_date, type.duration_days);
        live.end_date = newEnd;
        save('Абонемент продлён до ' + fmtDate(newEnd) + '. Оплачено: ' + money(type.price));
        return;
      }
    }

    const end = type.duration_days === 1 ? start : addDays(start, type.duration_days);
    db.subscriptions.push({
      id: nextId(db.subscriptions),
      client_id: client.id,
      type_id: type.id,
      staff_id: null,           // оформлен самим клиентом на сайте
      start_date: start,
      end_date: end,
      status: 'активен'
    });
    save('Абонемент оформлен до ' + fmtDate(end) + '. Оплачено: ' + money(type.price));
  }, 'Оплатить и оформить');

  // сумма к оплате обновляется при выборе типа
  const form = document.querySelector('.overlay form');
  function showPay() {
    const type = byId(db.subscription_types, Number(form.elements['type'].value));
    const start = form.elements['start'].value || todayISO();
    const end = type.duration_days === 1 ? start : addDays(start, type.duration_days);
    el('pay-info').innerHTML = `К оплате: <b>${money(type.price)}</b><br><span class="muted">Действует до ${fmtDate(end)}. Оплата демонстрационная.</span>`;
  }
  form.elements['type'].onchange = showPay;
  form.elements['start'].onchange = showPay;
  showPay();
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

// История посещений: сюда попадают тренировки, которые тренер или администратор отметил как посещённые,
// и обычные отметки посещения зала
function showVisits() {
  const visits = db.visits
    .filter(visit => visit.client_id === client.id)
    .sort((a, b) => (a.visit_datetime < b.visit_datetime ? 1 : -1));

  el('visits-title').textContent = 'История посещений (всего ' + visits.length + ')';

  let rows = '';
  visits.slice(0, 20).forEach(visit => {
    const training = visit.training_id ? byId(db.trainings, visit.training_id) : null;
    const trainer = training ? byId(db.staff, training.trainer_id) : null;
    const what = training
      ? esc(training.title) + (trainer ? ' · ' + esc(shortName(trainer.full_name)) : '')
      : '<span class="muted">Посещение зала</span>';

    rows += `
      <tr>
        <td data-label="Дата">${fmtDate(visit.visit_datetime)}</td>
        <td data-label="Время">${visit.visit_datetime.slice(11, 16)}</td>
        <td data-label="Занятие">${what}</td>
      </tr>
    `;
  });

  document.querySelector('#my-visits tbody').innerHTML = rows
    || '<tr><td colspan="3" class="empty">Посещений пока нет</td></tr>';
}


/* ---------- Расписание и запись ---------- */

function showSubWarning() {
  const hasSub = db.subscriptions.some(sub => sub.client_id === client.id && statusOf(sub) === 'активен');
  el('sub-warning').innerHTML = hasSub ? '' : `
    <div class="warn-box">У вас нет действующего абонемента, записаться на тренировку не получится.
      <a href="#main" id="warn-buy">Оформить абонемент</a></div>
  `;
  const link = el('warn-buy');
  if (link) link.onclick = () => setTimeout(buyForm, 50);
}

function showTrainerCards() {
  const trainers = db.staff.filter(p => p.role === 'тренер');

  let html = `
    <button type="button" class="tcard ${trainerFilter === 0 ? 'on' : ''}" data-trainer="0">
      <span class="ava ava-m ava-none">Все</span>
      <span class="tcard-text"><b>Все тренеры</b><span>показать всё расписание</span></span>
    </button>
  `;
  trainers.forEach(p => {
    html += `
      <button type="button" class="tcard ${trainerFilter === p.id ? 'on' : ''}" data-trainer="${p.id}">
        ${avatar(p, 'm')}
        <span class="tcard-text"><b>${esc(shortName(p.full_name))}</b><span>${esc(p.specialization || 'тренер')}</span></span>
      </button>
    `;
  });
  el('trainer-cards').innerHTML = html;
}

function showSchedule() {
  const from = el('s-from').value;
  const to = el('s-to').value;
  const now = nowISO();

  const items = db.trainings
    .filter(t => {
      const date = t.start.slice(0, 10);
      return t.status !== 'отменена' && t.start > now
        && (!trainerFilter || t.trainer_id === trainerFilter)
        && (!from || date >= from) && (!to || date <= to);
    })
    .sort((a, b) => (a.start < b.start ? -1 : 1));

  if (!items.length) {
    el('schedule-list').innerHTML = '<div class="empty-box">Тренировок за выбранный период нет</div>';
    return;
  }

  let html = '';
  let day = '';
  items.forEach(t => {
    const date = t.start.slice(0, 10);
    if (date !== day) {
      day = date;
      html += `<h2 class="day-h">${fmtDay(date)}${date === todayISO() ? ' · сегодня' : ''}</h2>`;
    }

    const trainer = byId(db.staff, t.trainer_id);
    const mine = activeBooking(db, client.id, t.id);
    const free = freePlaces(db, t);

    let action;
    if (mine) {
      action = `<span class="badge badge-ok">Вы записаны</span>
        <button class="btn btn-sm btn-line" data-act="cancel" data-id="${mine.id}">Отменить</button>`;
    } else if (free <= 0) {
      action = '<span class="badge badge-gray">Мест нет</span>';
    } else {
      action = `<button class="btn btn-sm" data-act="book" data-id="${t.id}">Записаться</button>`;
    }

    html += `
      <div class="slot">
        <div class="slot-head">
          <div class="slot-time"><b>${fmtTimeRange(t)}</b><span>${t.duration_min} мин</span></div>
          <div class="slot-main">
            <div class="slot-title">${esc(t.title)}</div>
            <div class="slot-sub">${avatar(trainer, 's')} ${esc(trainer ? trainer.full_name : '?')} · свободно мест: ${Math.max(free, 0)} из ${t.capacity}</div>
          </div>
          <div class="slot-btns">${action}</div>
        </div>
      </div>
    `;
  });
  el('schedule-list').innerHTML = html;
}

function bookTraining(t) {
  const error = bookingError(db, client.id, t, false);
  if (error) {
    toast(error, true);
    return;
  }
  const question = 'Записаться на «' + t.title + '», ' + fmtDay(t.start) + ' в ' + t.start.slice(11, 16) + '?';
  if (!confirm(question)) return;

  addBooking(db, client.id, t, 'client');
  save('Вы записаны на тренировку');
}

function cancelMyBooking(booking) {
  const t = byId(db.trainings, booking.training_id);
  if (!clientCanCancel(t)) {
    toast('Отменить можно не позднее чем за ' + CANCEL_HOURS + ' ч до начала. Обратитесь к администратору.', true);
    return;
  }
  if (!confirm('Отменить запись на «' + t.title + '», ' + fmtDateTime(t.start) + '?')) return;

  cancelBooking(db, booking, 'client');
  save('Запись отменена');
}

function showBookings() {
  const mine = db.bookings
    .filter(b => b.client_id === client.id)
    .map(b => ({ b: b, t: byId(db.trainings, b.training_id) }))
    .filter(item => item.t);

  const upcoming = mine
    .filter(item => item.b.status === 'записан' && item.t.status !== 'отменена' && trainingEnd(item.t) > new Date())
    .sort((x, y) => (x.t.start < y.t.start ? -1 : 1));

  const past = mine
    .filter(item => upcoming.indexOf(item) === -1)
    .sort((x, y) => (x.t.start < y.t.start ? 1 : -1));

  function trainerText(t) {
    const trainer = byId(db.staff, t.trainer_id);
    return trainer ? avatar(trainer, 's') + ' ' + esc(shortName(trainer.full_name)) : '?';
  }

  let upRows = '';
  upcoming.forEach(item => {
    upRows += `
      <tr>
        <td data-label="Дата">${fmtDay(item.t.start)}</td>
        <td data-label="Время">${fmtTimeRange(item.t)}</td>
        <td data-label="Тренировка">${esc(item.t.title)}</td>
        <td data-label="Тренер">${trainerText(item.t)}</td>
        <td class="act"><button class="lnk lnk-del" data-id="${item.b.id}">Отменить запись</button></td>
      </tr>
    `;
  });
  document.querySelector('#up-table tbody').innerHTML = upRows
    || '<tr><td colspan="5" class="empty">Предстоящих записей нет. Выберите тренировку во вкладке «Расписание».</td></tr>';

  let pastRows = '';
  past.forEach(item => {
    let status = bookingBadge(item.b.status);
    if (item.b.status === 'записан') status = '<span class="badge badge-gray">прошла</span>';
    if (item.t.status === 'отменена') status = '<span class="badge badge-bad">тренировка отменена</span>';

    pastRows += `
      <tr>
        <td data-label="Дата">${fmtDate(item.t.start)}</td>
        <td data-label="Время">${fmtTimeRange(item.t)}</td>
        <td data-label="Тренировка">${esc(item.t.title)}</td>
        <td data-label="Тренер">${trainerText(item.t)}</td>
        <td data-label="Статус">${status}</td>
      </tr>
    `;
  });
  document.querySelector('#past-table tbody').innerHTML = pastRows
    || '<tr><td colspan="5" class="empty">Записей пока нет</td></tr>';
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
