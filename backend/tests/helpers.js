const { createApp } = require('../src/app');
const { loadConfig } = require('../src/config');

async function fixture(t, options = {}) {
  const config = loadConfig({ JWT_SECRET: 'test-only-secret-for-isolated-fixtures-12345' });
  config.databasePath = options.filename || ':memory:';
  config.demo = options.demo || false;
  config.rateLimits = { auth: 1000, chat: 1000, ...options.rateLimits };
  const app = await createApp({ config, llmClient: options.client ?? null });
  const server = await new Promise((resolve) => {
    const running = app.listen(0, '127.0.0.1', () => resolve(running));
  });
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    await app.locals.close();
  });
  async function request(url, { method = 'GET', body, token, headers = {} } = {}) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}${url}`, {
      method,
      headers: { ...(body !== undefined && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }), ...headers },
      ...(body !== undefined && { body: typeof body === 'string' ? body : JSON.stringify(body) }),
    });
    const data = await response.json();
    return { status: response.status, data, headers: response.headers };
  }
  async function register(name = 'athlete') {
    const result = await request('/api/auth/register', { method: 'POST', body: { username: name, email: `${name}@example.test`, password: 'test-password-123' } });
    if (result.status !== 201) throw new Error(JSON.stringify(result.data));
    return result.data;
  }
  return { app, request, register, config };
}

const profile = { weight_kg: 80, height_cm: 180, age: 25, gender: 'male', goal: 'cut', activity_level: 'moderate' };
module.exports = { fixture, profile };
