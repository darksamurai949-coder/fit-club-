// Сервер для FitClub (Node.js, без библиотек).
// Отдаёт файлы сайта и сохраняет изменения в файл data/db.json.
// Запуск: node server.js, затем открыть http://localhost:3000
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const ROOT = __dirname;
const DB_FILE = path.join(ROOT, 'data', 'db.json');
const INIT_FILE = path.join(ROOT, 'data', 'db.initial.json');
const TABLES = ['clients', 'subscription_types', 'subscriptions', 'visits', 'staff', 'trainings', 'bookings'];
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml'
};

function send(res, code, body, type) {
  res.writeHead(code, { 'Content-Type': type || 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}

http.createServer(function (req, res) {
  const url = decodeURIComponent(req.url.split('?')[0]);

  // чтение базы
  if (url === '/api/db' && req.method === 'GET') {
    // старый db.json без расписания дополняем пустыми таблицами
    const db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    ['trainings', 'bookings'].forEach(function (table) {
      if (!Array.isArray(db[table])) db[table] = [];
    });
    return send(res, 200, JSON.stringify(db));
  }

  // запись базы
  if (url === '/api/db' && req.method === 'POST') {
    let body = '';
    req.on('data', function (chunk) {
      body += chunk;
      if (body.length > 5e6) req.destroy();
    });
    req.on('end', function () {
      try {
        const db = JSON.parse(body);
        TABLES.forEach(function (table) {
          if (!Array.isArray(db[table])) {
            throw new Error('нет таблицы ' + table);
          }
        });
        fs.writeFileSync(DB_FILE + '.tmp', JSON.stringify(db, null, 2));
        fs.renameSync(DB_FILE + '.tmp', DB_FILE);
        send(res, 200, '{"ok":true}');
      } catch (e) {
        send(res, 400, JSON.stringify({ ok: false, error: e.message }));
      }
    });
    return;
  }

  // возврат исходных данных
  if (url === '/api/reset' && req.method === 'POST') {
    fs.copyFileSync(INIT_FILE, DB_FILE);
    return send(res, 200, '{"ok":true}');
  }

  // файлы сайта
  const name = url === '/' ? 'index.html' : url.slice(1);
  const file = path.join(ROOT, name);
  const inSite = file.startsWith(ROOT + path.sep) && name !== 'server.js';
  if (!inSite || !TYPES[path.extname(file)] || !fs.existsSync(file)) {
    return send(res, 404, 'Страница не найдена', 'text/plain; charset=utf-8');
  }
  send(res, 200, fs.readFileSync(file), TYPES[path.extname(file)]);
}).listen(PORT, function () {
  console.log('FitClub: http://localhost:' + PORT);
});
