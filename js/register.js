// Регистрация клиента. Данные записываются в базу (таблица clients).

if (!showIfAlreadyLoggedIn()) {
  setupRegister();
}

function setupRegister() {
  el('form-register').onsubmit = async event => {
    event.preventDefault();
    el('reg-err').textContent = '';

    const name = el('r-name').value.trim().replace(/\s+/g, ' ');
    const birth = el('r-birth').value;
    const phone = el('r-phone').value.trim();
    const email = el('r-email').value.trim();
    const password = el('r-pass').value;
    const password2 = el('r-pass2').value;

    const db = await loadDB();
    if (!db) return;

    // проверяем поля по очереди, у каждого поля своя ошибка
    const errors = {};

    if (!name) {
      errors['r-name'] = 'Введите ФИО';
    } else if (!/^[A-Za-zА-Яа-яЁё\- ]+$/.test(name)) {
      errors['r-name'] = 'ФИО может содержать только буквы';
    } else if (name.split(' ').length < 2) {
      errors['r-name'] = 'Введите фамилию и имя';
    }

    if (!birth) {
      errors['r-birth'] = 'Укажите дату рождения';
    } else if (birth > todayISO()) {
      errors['r-birth'] = 'Дата рождения не может быть в будущем';
    } else if (birth > addDays(todayISO(), -14 * 365)) {
      errors['r-birth'] = 'Регистрация доступна с 14 лет';
    }

    if (!phone) {
      errors['r-phone'] = 'Введите номер телефона';
    } else if (digits(phone).length < 10 || digits(phone).length > 11) {
      errors['r-phone'] = 'Введите номер полностью, например +7 (916) 123-45-67';
    } else if (db.clients.some(c => digits(c.phone).slice(-10) === digits(phone).slice(-10))) {
      errors['r-phone'] = 'Клиент с таким телефоном уже зарегистрирован';
    }

    if (!email) {
      errors['r-email'] = 'Введите email';
    } else if (!validEmail(email)) {
      errors['r-email'] = 'Введите корректный email';
    } else if (db.clients.some(c => c.email.toLowerCase() === email.toLowerCase())) {
      errors['r-email'] = 'Этот email уже используется';
    }

    if (!password) {
      errors['r-pass'] = 'Придумайте пароль';
    } else if (password.length < 6) {
      errors['r-pass'] = 'Пароль должен быть не короче 6 символов';
    }

    if (!password2) {
      errors['r-pass2'] = 'Повторите пароль';
    } else if (password !== password2) {
      errors['r-pass2'] = 'Пароли не совпадают';
    }

    if (showErrors(errors)) return;

    // всё верно, записываем клиента в базу
    const client = {
      id: nextId(db.clients),
      full_name: name,
      birth_date: birth,
      phone: formatPhone(phone),
      email: email,
      password_hash: sha256(password)
    };
    db.clients.push(client);
    await saveDB(db);

    // сразу входим в личный кабинет
    setUser({ role: 'client', id: client.id, name: client.full_name });
    el('form-register').style.display = 'none';
    el('reg-ok').textContent = 'Регистрация прошла успешно. Сейчас откроется ваш личный кабинет.';
    setTimeout(() => {
      location.href = 'client.html';
    }, 1200);
  };
}
