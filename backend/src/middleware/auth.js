const jwt = require('jsonwebtoken');
const { HttpError, asyncRoute } = require('../errors');

const PUBLIC_USER_COLUMNS = 'id, username, email, height_cm, weight_kg, age, gender, goal, activity_level, created_at, updated_at';

function signToken(user, secret) {
  return jwt.sign({}, secret, { subject: String(user.id), issuer: 'tren', audience: 'tren-web', expiresIn: '7d', algorithm: 'HS256' });
}

function authenticate(db, secret) {
  return asyncRoute(async (req, _res, next) => {
    const match = /^Bearer ([^\s]+)$/i.exec(req.headers.authorization || '');
    if (!match) throw new HttpError(401, 'Войдите в аккаунт.', undefined, 'AUTH_REQUIRED');
    let payload;
    try {
      payload = jwt.verify(match[1], secret, { algorithms: ['HS256'], issuer: 'tren', audience: 'tren-web' });
    } catch {
      throw new HttpError(401, 'Сессия истекла. Войдите снова.', undefined, 'SESSION_EXPIRED');
    }
    if (!/^\d+$/.test(payload.sub || '')) throw new HttpError(401, 'Недействительная сессия.');
    const user = await db.get(`SELECT ${PUBLIC_USER_COLUMNS} FROM users WHERE id = ?`, [payload.sub]);
    if (!user) throw new HttpError(401, 'Аккаунт не найден.', undefined, 'AUTH_REQUIRED');
    req.user = user;
    next();
  });
}

module.exports = { PUBLIC_USER_COLUMNS, signToken, authenticate };
