import { state, sessionSignal, setSession } from './state.js';

export class ApiError extends Error {
  constructor(message, status = 0, fields = {}, code = '') {
    super(message);
    this.status = status;
    this.fields = fields;
    this.code = code;
  }
}

export async function api(url, { method = 'GET', body, signal, auth = true } = {}) {
  const token = auth ? state.token : null;
  const signals = [AbortSignal.timeout(15000), ...(auth ? [sessionSignal()] : []), ...(signal ? [signal] : [])];
  let response;
  try {
    response = await fetch(url, {
      method,
      signal: AbortSignal.any(signals),
      headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError(error.name === 'TimeoutError' ? 'Сервер отвечает слишком долго. Попробуйте ещё раз.' : 'Нет связи с сервером. Проверьте подключение и повторите запрос.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && token && token === state.token) {
      setSession(null, null);
      window.dispatchEvent(new CustomEvent('session-expired'));
    }
    throw new ApiError(data.error || 'Не удалось выполнить запрос.', response.status, data.fields, data.code);
  }
  return data;
}
