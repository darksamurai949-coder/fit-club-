// Расписание тренировок: общая логика для клиента, тренера и администратора.
// Таблицы базы: trainings (занятия тренеров) и bookings (записи клиентов на занятия).
// Статусы записи: «записан», «посещено», «пропущено», «отменена».

const CANCEL_HOURS = 2;          // клиент может отменить запись не позднее чем за 2 часа
const BOOKED_STATUSES = ['записан', 'посещено', 'пропущено']; // записи, которые занимают место

/* ---------- Время ---------- */

function minutesUntil(iso) {
  return (new Date(iso) - new Date()) / 60000;
}

function trainingEnd(t) {
  return new Date(new Date(t.start).getTime() + t.duration_min * 60000);
}

function fmtTimeRange(t) {
  const end = trainingEnd(t);
  return t.start.slice(11, 16) + '–' + pad(end.getHours()) + ':' + pad(end.getMinutes());
}


/* ---------- Выборки ---------- */

function trainingBookings(db, trainingId) {
  return db.bookings.filter(b => b.training_id === trainingId);
}

function takenPlaces(db, t) {
  return trainingBookings(db, t.id).filter(b => BOOKED_STATUSES.includes(b.status)).length;
}

function freePlaces(db, t) {
  return t.capacity - takenPlaces(db, t);
}

function activeBooking(db, clientId, trainingId) {
  return db.bookings.find(b => {
    return b.client_id === clientId && b.training_id === trainingId && BOOKED_STATUSES.includes(b.status);
  }) || null;
}

// Абонемент, который действует в указанный день (не заморожен и дата входит в срок)
function subCovering(db, clientId, date) {
  return db.subscriptions.find(sub => {
    return sub.client_id === clientId && sub.status !== 'заморожен'
      && sub.start_date <= date && date <= sub.end_date;
  }) || null;
}


/* ---------- Правила записи ---------- */

// Возвращает текст ошибки или null, если записаться можно.
// byStaff = true, если клиента записывает тренер или администратор.
function bookingError(db, clientId, t, byStaff) {
  if (t.status === 'отменена') return 'Тренировка отменена';

  if (byStaff) {
    if (trainingEnd(t) < new Date()) return 'Тренировка уже прошла';
  } else if (minutesUntil(t.start) <= 0) {
    return 'Тренировка уже началась';
  }

  if (activeBooking(db, clientId, t.id)) return 'Клиент уже записан на эту тренировку';
  if (freePlaces(db, t) <= 0) return 'Свободных мест нет';

  // нельзя быть на двух тренировках одновременно
  const tStart = new Date(t.start).getTime();
  const tEnd = trainingEnd(t).getTime();
  const overlap = db.bookings.some(b => {
    if (b.client_id !== clientId || b.status !== 'записан') return false;
    const other = byId(db.trainings, b.training_id);
    if (!other || other.status === 'отменена') return false;
    const oStart = new Date(other.start).getTime();
    const oEnd = trainingEnd(other).getTime();
    return tStart < oEnd && oStart < tEnd;
  });
  if (overlap) return 'В это время уже есть другая тренировка';

  if (!subCovering(db, clientId, t.start.slice(0, 10))) {
    return 'На ' + fmtDate(t.start) + ' нет действующего абонемента';
  }
  return null;
}

function addBooking(db, clientId, t, by) {
  const booking = {
    id: nextId(db.bookings),
    training_id: t.id,
    client_id: clientId,
    status: 'записан',
    created_at: nowISO(),
    cancelled_by: null
  };
  db.bookings.push(booking);
  return booking;
}

function clientCanCancel(t) {
  return minutesUntil(t.start) >= CANCEL_HOURS * 60;
}

function cancelBooking(db, booking, by) {
  booking.status = 'отменена';
  booking.cancelled_by = by;
  if (booking.visit_id) removeVisit(db, booking);
}

function removeVisit(db, booking) {
  db.visits = db.visits.filter(v => v.id !== booking.visit_id);
  delete booking.visit_id;
}

// Отмена тренировки целиком: все активные записи тоже отменяются
function cancelTraining(db, t, by) {
  t.status = 'отменена';
  trainingBookings(db, t.id).forEach(b => {
    if (b.status === 'записан') {
      b.status = 'отменена';
      b.cancelled_by = by;
    }
  });
}

// Отметка посещения: «посещено» добавляет запись в историю посещений клиента,
// «пропущено» её не добавляет, «записан» возвращает отметку назад.
// Возвращает текст ошибки или null.
function markBooking(db, booking, status, staffId) {
  const t = byId(db.trainings, booking.training_id);
  if (!t || t.status === 'отменена') return 'Тренировка отменена';
  if (status !== 'записан' && minutesUntil(t.start) > 30) {
    return 'Отмечать можно за 30 минут до начала и позже';
  }

  if (booking.visit_id) removeVisit(db, booking);

  if (status === 'посещено') {
    const visit = {
      id: nextId(db.visits),
      client_id: booking.client_id,
      staff_id: staffId,
      visit_datetime: t.start,
      training_id: t.id
    };
    db.visits.push(visit);
    booking.visit_id = visit.id;
  }
  booking.status = status;
  return null;
}

// Создание тренировок (repeat > 1 повторяет её каждую неделю)
function createTrainings(db, data) {
  let created = 0;
  for (let i = 0; i < data.repeat; i++) {
    const date = addDays(data.date, i * 7);
    db.trainings.push({
      id: nextId(db.trainings),
      trainer_id: data.trainer_id,
      start: date + 'T' + data.time,
      duration_min: data.duration,
      title: data.title,
      capacity: data.capacity,
      status: 'запланирована'
    });
    created++;
  }
  return created;
}

// Тренировка пересекается по времени с другой тренировкой этого же тренера?
function trainerBusy(db, trainerId, date, time, duration) {
  const start = new Date(date + 'T' + time).getTime();
  const end = start + duration * 60000;
  return db.trainings.some(t => {
    if (t.trainer_id !== trainerId || t.status === 'отменена') return false;
    const s = new Date(t.start).getTime();
    return start < trainingEnd(t).getTime() && s < end;
  });
}


/* ---------- Оформление ---------- */

function bookingBadge(status) {
  const types = { 'записан': 'frz', 'посещено': 'ok', 'пропущено': 'bad', 'отменена': 'gray' };
  return '<span class="badge badge-' + types[status] + '">' + status + '</span>';
}

function placesText(db, t) {
  return takenPlaces(db, t) + ' из ' + t.capacity;
}


/* ---------- Панель расписания для администратора и тренера ---------- */

// opts: { root: id элемента, db, me, mode: 'admin' | 'trainer', changed(message) }
function initSchedulePanel(opts) {
  const db = opts.db;
  const isAdmin = opts.mode === 'admin';
  const root = el(opts.root);

  root.innerHTML = `
    <div class="page-head">
      <h1>${isAdmin ? 'Расписание тренировок' : 'Моё расписание'}</h1>
      <button class="btn" data-act="add-training">Добавить тренировку</button>
    </div>
    <div class="toolbar">
      ${isAdmin ? '<div class="fld"><label>Тренер</label><select data-f="trainer"></select></div>' : ''}
      <div class="fld"><label>С даты</label><input type="date" data-f="from"></div>
      <div class="fld"><label>По дату</label><input type="date" data-f="to"></div>
    </div>
    <div data-f="list"></div>
  `;

  const fromInput = root.querySelector('[data-f="from"]');
  const toInput = root.querySelector('[data-f="to"]');
  const list = root.querySelector('[data-f="list"]');
  const trainerSelect = root.querySelector('[data-f="trainer"]');

  fromInput.value = todayISO();
  toInput.value = addDays(todayISO(), 14);

  function trainers() {
    return db.staff.filter(p => p.role === 'тренер');
  }

  function fillTrainers() {
    if (!trainerSelect) return;
    const selected = trainerSelect.value;
    let options = '<option value="">Все тренеры</option>';
    trainers().forEach(p => {
      options += `<option value="${p.id}">${esc(p.full_name)}</option>`;
    });
    trainerSelect.innerHTML = options;
    trainerSelect.value = selected;
  }

  function render() {
    fillTrainers();
    const from = fromInput.value;
    const to = toInput.value;
    const trainerId = isAdmin ? Number(trainerSelect.value) : opts.me.id;

    const items = db.trainings
      .filter(t => {
        const date = t.start.slice(0, 10);
        return (!trainerId || t.trainer_id === trainerId) && (!from || date >= from) && (!to || date <= to);
      })
      .sort((a, b) => (a.start < b.start ? -1 : 1));

    if (!items.length) {
      list.innerHTML = '<div class="empty-box">Тренировок за выбранный период нет</div>';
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
      html += slotHTML(t);
    });
    list.innerHTML = html;
  }

  function slotHTML(t) {
    const trainer = byId(db.staff, t.trainer_id);
    const cancelled = t.status === 'отменена';
    const finished = trainingEnd(t) < new Date();
    const bookings = trainingBookings(db, t.id);

    let state = '';
    if (cancelled) state = '<span class="badge badge-bad">отменена</span>';
    else if (finished) state = '<span class="badge badge-gray">прошла</span>';

    let buttons = '';
    if (!cancelled && !finished) {
      buttons = `
        <button class="btn btn-sm" data-act="add-client" data-id="${t.id}">Записать клиента</button>
        <button class="btn btn-sm btn-line" data-act="cancel-training" data-id="${t.id}">Отменить тренировку</button>
      `;
    }

    let rows = '';
    bookings.forEach(b => {
      const client = byId(db.clients, b.client_id);
      let acts = '';
      if (!cancelled && b.status === 'записан') {
        acts = `
          <button class="lnk" data-act="came" data-id="${b.id}">Пришёл</button>
          <button class="lnk" data-act="missed" data-id="${b.id}">Не пришёл</button>
          <button class="lnk lnk-del" data-act="cancel-booking" data-id="${b.id}">Отменить запись</button>
        `;
      } else if (!cancelled && (b.status === 'посещено' || b.status === 'пропущено')) {
        acts = `<button class="lnk" data-act="undo" data-id="${b.id}">Снять отметку</button>`;
      }
      rows += `
        <tr>
          <td data-label="Клиент">${esc(client ? client.full_name : '?')}</td>
          <td data-label="Телефон">${esc(client ? client.phone : '')}</td>
          <td data-label="Статус">${bookingBadge(b.status)}${b.status === 'отменена' && b.cancelled_by ? ' <span class="muted small">(' + cancelledByText(b.cancelled_by) + ')</span>' : ''}</td>
          <td class="act">${acts}</td>
        </tr>
      `;
    });

    const table = rows
      ? `<table class="tbl slot-tbl"><thead><tr><th>Клиент</th><th>Телефон</th><th>Статус</th><th></th></tr></thead><tbody>${rows}</tbody></table>`
      : '<div class="muted slot-empty">Пока никто не записан</div>';

    return `
      <div class="slot ${cancelled ? 'slot-off' : ''}">
        <div class="slot-head">
          <div class="slot-time"><b>${fmtTimeRange(t)}</b><span>${t.duration_min} мин</span></div>
          <div class="slot-main">
            <div class="slot-title">${esc(t.title)} ${state}</div>
            <div class="slot-sub">
              ${isAdmin ? avatar(trainer, 's') + ' ' + esc(trainer ? trainer.full_name : '?') + ' · ' : ''}Записано: ${placesText(db, t)}
            </div>
          </div>
          <div class="slot-btns">${buttons}</div>
        </div>
        ${table}
      </div>
    `;
  }

  function cancelledByText(by) {
    if (by === 'client') return 'клиентом';
    if (by === 'trainer') return 'тренером';
    return 'администратором';
  }

  /* --- действия --- */

  function addTraining() {
    let trainerField = '';
    if (isAdmin) {
      let options = '';
      trainers().forEach(p => {
        options += `<option value="${p.id}">${esc(p.full_name)}</option>`;
      });
      trainerField = `<label>Тренер</label><select name="trainer">${options}</select>`;
    }

    const fields = `
      ${trainerField}
      <label>Название</label>
      <input name="title" value="Силовая тренировка">
      <label>Дата</label>
      <input name="date" type="date" value="${addDays(todayISO(), 1)}">
      <label>Время начала</label>
      <input name="time" type="time" value="18:00">
      <label>Длительность, мин</label>
      <input name="duration" type="number" min="15" max="180" step="5" value="60">
      <label>Мест</label>
      <input name="capacity" type="number" min="1" max="30" value="6">
      <label>Повторять</label>
      <select name="repeat">
        <option value="1">Один раз</option>
        <option value="4">Каждую неделю, 4 раза</option>
        <option value="8">Каждую неделю, 8 раз</option>
      </select>
    `;

    openForm('Новая тренировка', fields, form => {
      const trainerId = isAdmin ? Number(form.elements['trainer'].value) : opts.me.id;
      const data = {
        trainer_id: trainerId,
        title: form.elements['title'].value.trim().replace(/\s+/g, ' '),
        date: form.elements['date'].value,
        time: form.elements['time'].value,
        duration: Number(form.elements['duration'].value),
        capacity: Number(form.elements['capacity'].value),
        repeat: Number(form.elements['repeat'].value)
      };

      if (!trainerId) return 'Выберите тренера';
      if (data.title.length < 3) return 'Введите название тренировки';
      if (!data.date || !data.time) return 'Укажите дату и время';
      if (data.date + 'T' + data.time <= nowISO()) return 'Дата и время должны быть в будущем';
      if (!(data.duration >= 15 && data.duration <= 180)) return 'Длительность: от 15 до 180 минут';
      if (!(data.capacity >= 1 && data.capacity <= 30)) return 'Количество мест: от 1 до 30';

      for (let i = 0; i < data.repeat; i++) {
        if (trainerBusy(db, trainerId, addDays(data.date, i * 7), data.time, data.duration)) {
          return 'У тренера уже есть тренировка в это время (' + fmtDate(addDays(data.date, i * 7)) + ')';
        }
      }

      const count = createTrainings(db, data);
      opts.changed(count > 1 ? 'Добавлено тренировок: ' + count : 'Тренировка добавлена');
    }, 'Добавить');
  }

  function addClient(t) {
    let options = '<option value="">— выберите клиента —</option>';
    db.clients.slice().sort((a, b) => a.full_name.localeCompare(b.full_name, 'ru')).forEach(c => {
      options += `<option value="${c.id}">${esc(c.full_name)}</option>`;
    });

    const fields = `
      <p class="muted">${esc(t.title)}, ${fmtDay(t.start)}, ${fmtTimeRange(t)}. Свободно мест: ${freePlaces(db, t)}</p>
      <label>Клиент</label>
      <select name="client">${options}</select>
    `;

    openForm('Записать клиента', fields, form => {
      const clientId = Number(form.elements['client'].value);
      if (!clientId) return 'Выберите клиента';
      const error = bookingError(db, clientId, t, true);
      if (error) return error;

      addBooking(db, clientId, t, opts.mode);
      opts.changed('Клиент записан на тренировку');
    }, 'Записать');
  }

  root.onclick = event => {
    const button = event.target.closest('[data-act]');
    if (!button) return;

    const act = button.getAttribute('data-act');
    const id = Number(button.getAttribute('data-id'));
    const booking = byId(db.bookings, id);
    const training = byId(db.trainings, id);

    if (act === 'add-training') return addTraining();
    if (act === 'add-client') return addClient(training);

    if (act === 'cancel-training') {
      const n = trainingBookings(db, id).filter(b => b.status === 'записан').length;
      const question = 'Отменить тренировку «' + training.title + '» ' + fmtDateTime(training.start) + '?'
        + (n ? ' Записи клиентов (' + n + ') будут отменены.' : '');
      if (!confirm(question)) return;
      cancelTraining(db, training, opts.mode);
      return opts.changed('Тренировка отменена');
    }

    if (act === 'cancel-booking') {
      const client = byId(db.clients, booking.client_id);
      if (!confirm('Отменить запись клиента «' + (client ? client.full_name : '?') + '»?')) return;
      cancelBooking(db, booking, opts.mode);
      return opts.changed('Запись отменена');
    }

    if (act === 'came' || act === 'missed' || act === 'undo') {
      const status = act === 'came' ? 'посещено' : act === 'missed' ? 'пропущено' : 'записан';
      const error = markBooking(db, booking, status, opts.me.id);
      if (error) return toast(error, true);
      opts.changed(act === 'came' ? 'Посещение записано в историю клиента' : act === 'missed' ? 'Отмечено: не пришёл' : 'Отметка снята');
    }
  };

  fromInput.onchange = render;
  toInput.onchange = render;
  if (trainerSelect) trainerSelect.onchange = render;

  render();
  return { render: render };
}
