// Главная страница: цены и список тренеров берём из базы данных

async function fillPage() {
  const db = await loadDB();
  if (!db) return;

  // таблица цен
  let priceRows = '';
  db.subscription_types.forEach(type => {
    const term = type.duration_days === 1 ? '1 день' : type.duration_days + ' дней';
    priceRows += `
      <tr>
        <td data-label="Название">${esc(type.name)}</td>
        <td data-label="Срок действия">${term}</td>
        <td class="num" data-label="Цена">${money(type.price)}</td>
      </tr>
    `;
  });
  document.querySelector('#price-table tbody').innerHTML = priceRows;

  // тренеры
  let trainerList = '';
  db.staff
    .filter(person => person.role === 'тренер')
    .forEach(trainer => {
      trainerList += `
        <li class="trainer">
          ${avatar(trainer, 'xl')}
          <b>${esc(trainer.full_name)}</b>
          <span>${esc(trainer.specialization || 'тренер')}</span>
        </li>`;
    });
  el('trainer-list').innerHTML = trainerList;
}

fillPage();
