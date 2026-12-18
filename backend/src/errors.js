class HttpError extends Error {
  constructor(status, message, fields, code = 'REQUEST_ERROR') {
    super(message);
    this.status = status;
    this.fields = fields;
    this.code = code;
  }
}

const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

function errorHandler(error, req, res, _next) {
  if (res.headersSent) return;
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Некорректный JSON.', code: 'INVALID_JSON' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Запрос слишком большой.', code: 'BODY_TOO_LARGE' });
  }
  const status = error instanceof HttpError ? error.status : 500;
  if (status === 500) console.error('Request failed:', error.name);
  res.status(status).json({
    error: status === 500 ? 'Не удалось выполнить запрос. Попробуйте ещё раз.' : error.message,
    code: status === 500 ? 'INTERNAL_ERROR' : error.code,
    ...(error.fields && { fields: error.fields }),
  });
}

module.exports = { HttpError, asyncRoute, errorHandler };
