const express = require('express');
const bcrypt = require('bcryptjs');
const { rateLimit } = require('express-rate-limit');
const { HttpError, asyncRoute } = require('../errors');
const { credentials } = require('../validation');
const { PUBLIC_USER_COLUMNS, signToken } = require('../middleware/auth');

function authRoutes(db, config) {
  const router = express.Router();
  router.use(rateLimit({
    windowMs: 15 * 60 * 1000, limit: config.rateLimits.auth,
    standardHeaders: 'draft-8', legacyHeaders: false, skipSuccessfulRequests: true,
    message: { error: 'Слишком много попыток входа. Попробуйте через 15 минут.', code: 'RATE_LIMITED' },
  }));
  router.post('/register', asyncRoute(async (req, res) => {
    const { email, password, username } = credentials(req.body, true);
    const existing = await db.get('SELECT id FROM users WHERE lower(email) = ? OR username = ?', [email, username]);
    if (existing) throw new HttpError(409, 'Такое имя или email уже используется.', undefined, 'ACCOUNT_EXISTS');
    const passwordHash = await bcrypt.hash(password, 10);
    let result;
    try {
      result = await db.run('INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)', [username, email, passwordHash]);
    } catch (error) {
      if ([1555, 2067].includes(error.errcode)) throw new HttpError(409, 'Такое имя или email уже используется.', undefined, 'ACCOUNT_EXISTS');
      throw error;
    }
    const user = await db.get(`SELECT ${PUBLIC_USER_COLUMNS} FROM users WHERE id = ?`, [result.lastID]);
    res.status(201).json({ user, token: signToken(user, config.secret) });
  }));
  router.post('/login', asyncRoute(async (req, res) => {
    const { email, password } = credentials(req.body);
    const record = await db.get('SELECT * FROM users WHERE lower(email) = ?', [email]);
    if (!record || !await bcrypt.compare(password, record.password_hash)) throw new HttpError(401, 'Неверный email или пароль.', undefined, 'INVALID_CREDENTIALS');
    const user = await db.get(`SELECT ${PUBLIC_USER_COLUMNS} FROM users WHERE id = ?`, [record.id]);
    res.json({ user, token: signToken(user, config.secret) });
  }));
  if (config.demo) router.post('/demo', asyncRoute(async (_req, res) => {
    const user = await db.get(`SELECT ${PUBLIC_USER_COLUMNS} FROM users WHERE email = ?`, ['demo@tren.local']);
    res.json({ user, token: signToken(user, config.secret) });
  }));
  return router;
}

module.exports = { authRoutes };
