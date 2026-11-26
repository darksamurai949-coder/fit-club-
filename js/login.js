// Страница входа.
// Администраторы и тренеры входят на своих вкладках по логину и паролю, клиенты по телефону и паролю.

// если пользователь уже вошёл, повторно входить нельзя
if (!showIfAlreadyLoggedIn()) {
  setupLogin();
}

function setupLogin() {
  const errorBox = el('login-err');
  const tabs = ['admin', 'trainer', 'client'];

  function showTab(name) {
    tabs.forEach(tab => {
      el('form-' + tab).style.display = tab === name ? '' : 'none';
      el('tab-' + tab).className = tab === name ? 'on' : '';
    });
    errorBox.textContent = '';
    showErrors({});
  }

  tabs.forEach(tab => {
    el('tab-' + tab).onclick = () => showTab(tab);
  });

  // можно открыть нужную вкладку ссылкой: login.html#trainer
  const fromHash = location.hash.replace('#', '');
  if (tabs.includes(fromHash)) showTab(fromHash);


  // вход сотрудника: role = 'admin' или 'trainer', prefix = 'a' или 't'
  function staffLogin(role, prefix) {
    const staffRole = role === 'admin' ? 'администратор' : 'тренер';

    el('form-' + role).onsubmit = async event => {
      event.preventDefault();
      errorBox.textContent = '';

      const login = el(prefix + '-login').value.trim();
      const password = el(prefix + '-pass').value;

      const errors = {};
      if (!login) {
        errors[prefix + '-login'] = 'Введите логин';
      } else if (!/^[A-Za-z0-9_]{3,20}$/.test(login)) {
        errors[prefix + '-login'] = 'Логин: 3–20 латинских букв, цифр или _';
      }
      if (!password) {
        errors[prefix + '-pass'] = 'Введите пароль';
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

      // учётная запись другой роли на этой вкладке не открывается
      if (staff.role !== staffRole) {
        errorBox.textContent = staff.role === 'администратор'
          ? 'Это учётная запись администратора. Войдите на вкладке «Администратор».'
          : 'Это учётная запись тренера. Войдите на вкладке «Тренер».';
        return;
      }

      setUser({ role: role, id: staff.id, name: staff.full_name });
      location.href = role + '.html';
    };
  }

  staffLogin('admin', 'a');
  staffLogin('trainer', 't');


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
