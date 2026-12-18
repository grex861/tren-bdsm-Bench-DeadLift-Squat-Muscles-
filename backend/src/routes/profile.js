const express = require('express');
const { HttpError, asyncRoute } = require('../errors');
const { PROFILE_RULES, METRIC_RULES, validateFields, integerParam } = require('../validation');
const { PUBLIC_USER_COLUMNS } = require('../middleware/auth');

const utcDate = (value) => value && !value.includes('T') ? value.replace(' ', 'T') + 'Z' : value;

function profileRoutes(db, auth) {
  const router = express.Router();
  router.use(auth);
  router.get('/', (req, res) => res.json({ user: req.user }));
  router.put('/', asyncRoute(async (req, res) => {
    const values = validateFields(req.body, PROFILE_RULES);
    const keys = Object.keys(values);
    if (!keys.length) throw new HttpError(400, 'Укажите данные для обновления.');
    await db.run(`UPDATE users SET ${keys.map((key) => `${key} = ?`).join(', ')}, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`, [...keys.map((key) => values[key]), req.user.id]);
    const user = await db.get(`SELECT ${PUBLIC_USER_COLUMNS} FROM users WHERE id = ?`, [req.user.id]);
    res.json({ user, message: 'Профиль сохранён.' });
  }));
  router.post('/metrics', asyncRoute(async (req, res) => {
    const values = validateFields(req.body, METRIC_RULES, ['weight_kg']);
    const keys = Object.keys(values);
    const result = await db.transaction(async (tx) => {
      const inserted = await tx.run(`INSERT INTO user_metrics (user_id, ${keys.join(', ')}) VALUES (?, ${keys.map(() => '?').join(', ')})`, [req.user.id, ...keys.map((key) => values[key])]);
      await tx.run("UPDATE users SET weight_kg = ?, height_cm = COALESCE(?, height_cm), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?", [values.weight_kg, values.height_cm ?? null, req.user.id]);
      return inserted;
    });
    const metric = await db.get('SELECT * FROM user_metrics WHERE id = ?', [result.lastID]);
    const user = await db.get(`SELECT ${PUBLIC_USER_COLUMNS} FROM users WHERE id = ?`, [req.user.id]);
    res.status(201).json({ metric, user, metrics_id: result.lastID, message: 'Замер добавлен. Вес и рост в профиле обновлены.' });
  }));
  router.get('/metrics', asyncRoute(async (req, res) => {
    const limit = integerParam(req.query.limit, 100, 1, 200, 'limit');
    const offset = integerParam(req.query.offset, 0, 0, 1000000, 'offset');
    const { total } = await db.get('SELECT COUNT(*) AS total FROM user_metrics WHERE user_id = ?', [req.user.id]);
    const metrics = await db.all('SELECT * FROM user_metrics WHERE user_id = ? ORDER BY recorded_at DESC, id DESC LIMIT ? OFFSET ?', [req.user.id, limit, offset]);
    res.json({ metrics: metrics.map((row) => ({ ...row, recorded_at: utcDate(row.recorded_at) })), total, limit, offset, has_more: offset + metrics.length < total });
  }));
  router.delete('/metrics/:id', asyncRoute(async (req, res) => {
    const id = integerParam(req.params.id, undefined, 1, Number.MAX_SAFE_INTEGER, 'id');
    const { changes } = await db.run('DELETE FROM user_metrics WHERE id = ? AND user_id = ?', [id, req.user.id]);
    if (!changes) throw new HttpError(404, 'Замер не найден.');
    res.json({ message: 'Замер удалён. Текущий вес в профиле сохранён.' });
  }));
  return router;
}

module.exports = { profileRoutes };
