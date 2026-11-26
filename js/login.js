// Страница входа.
// Сотрудники входят по логину и паролю, клиенты по телефону и паролю.

// если пользователь уже вошёл, повторно входить нельзя
if (!showIfAlreadyLoggedIn()) {
  setupLogin();
}

function setupLogin() {
  const errorBox = el('login-err');

  function showTab(isStaff) {
    el('form-staff').style.display = isStaff ? '' : 'none';
    el('form-client').style.display = isStaff ? 'none' : '';
    el('tab-staff').className = isStaff ? 'on' : '';
    el('tab-client').className = isStaff ? '' : 'on';
    errorBox.textContent = '';
    showErrors({});
  }

  el('tab-staff').onclick = () => showTab(true);
  el('tab-client').onclick = () => showTab(false);


  // вход сотрудника
  el('form-staff').onsubmit = async event => {
    event.preventDefault();
    errorBox.textContent = '';

    const login = el('s-login').value.trim();
    const password = el('s-pass').value;

    const errors = {};
    if (!login) {
      errors['s-login'] = 'Введите логин';
    } else if (!/^[A-Za-z0-9_]{3,20}$/.test(login)) {
      errors['s-login'] = 'Логин: 3–20 латинских букв, цифр или _';
    }
    if (!password) {
      errors['s-pass'] = 'Введите пароль';
    }
    if (showErrors(errors)) return;

    const db = await loadDB();
    if (!db) return;

    const hash = sha256(password);
    const staff = db.staff.find(person => person.login === login && person.password_hash === hash);
    if (!staff) {
      errorBox.textContent = 'Неверный логин или пароль';
      return;
    }

    const role = staff.role === 'администратор' ? 'admin' : 'trainer';
    setUser({ role: role, id: staff.id, name: staff.full_name });
    location.href = role + '.html';
  };


  // вход клиента
  el('form-client').onsubmit = async event => {
    event.preventDefault();
    errorBox.textContent = '';

    const phone = digits(el('c-phone').value);
    const password = el('c-pass').value;

    const errors = {};
    if (!phone) {
      errors['c-phone'] = 'Введите номер телефона';
    } else if (phone.length < 10) {
      errors['c-phone'] = 'Введите номер полностью, например +7 (916) 123-45-67';
    }
    if (!password) {
      errors['c-pass'] = 'Введите пароль';
    }
    if (showErrors(errors)) return;

    const db = await loadDB();
    if (!db) return;

    const hash = sha256(password);
    const client = db.clients.find(item => {
      return digits(item.phone).slice(-10) === phone.slice(-10) && item.password_hash === hash;
    });
    if (!client) {
      errorBox.textContent = 'Неверный телефон или пароль';
      return;
    }

    setUser({ role: 'client', id: client.id, name: client.full_name });
    location.href = 'client.html';
  };
}
