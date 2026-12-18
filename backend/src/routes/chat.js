const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { HttpError, asyncRoute } = require('../errors');
const { objectBody } = require('../validation');

function chatRoutes(auth, service, config) {
  const router = express.Router();
  router.use(auth);
  router.get('/history', asyncRoute(async (req, res) => res.json({ messages: await service.history(req.user.id), mode: service.mode })));
  const clear = asyncRoute(async (req, res) => {
    await service.clear(req.user.id);
    res.json({ message: 'История очищена.' });
  });
  router.delete('/history', clear);
  router.post('/reset', clear);
  router.post('/', rateLimit({
    windowMs: 60 * 1000, limit: config.rateLimits.chat,
    keyGenerator: (req) => String(req.user.id), standardHeaders: 'draft-8', legacyHeaders: false,
    message: { error: 'Слишком много сообщений. Подождите минуту.', code: 'RATE_LIMITED' },
  }), asyncRoute(async (req, res) => {
    const { message } = objectBody(req.body);
    if (typeof message !== 'string' || !message.trim() || message.length > 2000) {
      throw new HttpError(400, 'Сообщение должно содержать от 1 до 2000 символов.', { message: 'Введите сообщение до 2000 символов.' }, 'VALIDATION_ERROR');
    }
    res.json(await service.send(req.user, message.trim()));
  }));
  return router;
}

module.exports = { chatRoutes };
