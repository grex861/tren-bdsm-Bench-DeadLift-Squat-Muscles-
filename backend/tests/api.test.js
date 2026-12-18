const { test } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { fixture, profile } = require('./helpers');

test('registration, case-insensitive login, duplicates, and protected routes', async (t) => {
  const { request, register } = await fixture(t);
  const health = await request('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.status, 'ok');
  assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
  const { user, token } = await register();
  assert.equal(user.password_hash, undefined);
  assert.ok(token);
  const login = await request('/api/auth/login', { method: 'POST', body: { email: 'ATHLETE@EXAMPLE.TEST', password: 'test-password-123' } });
  assert.equal(login.status, 200);
  assert.equal(login.data.user.id, user.id);
  assert.equal((await request('/api/auth/login', { method: 'POST', body: { email: user.email, password: 'incorrect' } })).status, 401);
  assert.equal((await request('/api/auth/register', { method: 'POST', body: { username: 'another', email: user.email, password: 'test-password-123' } })).status, 409);
  assert.equal((await request('/api/auth/register', { method: 'POST', body: { username: '<script>', email: 'invalid', password: 'short' } })).status, 400);
  for (const [url, method, body] of [['/api/profile', 'GET'], ['/api/profile/metrics', 'GET'], ['/api/nutrition/calculate', 'POST', profile], ['/api/chat', 'POST', { message: 'hi' }], ['/api/recommendations/generate', 'POST', {}]]) {
    assert.equal((await request(url, { method, body })).status, 401, url);
  }
  assert.equal((await request('/api/profile', { token: 'invalid' })).status, 401);
  assert.equal((await request('/api/profile', { token })).headers.get('cache-control'), 'no-store');
});

test('profile, metrics, pagination, atomic profile synchronization, and user isolation', async (t) => {
  const { request, register } = await fixture(t);
  const first = await register('first');
  const second = await register('second');
  const update = await request('/api/profile', { method: 'PUT', token: first.token, body: profile });
  assert.equal(update.status, 200);
  assert.equal(update.data.user.goal, 'cut');
  const invalid = await request('/api/profile', { method: 'PUT', token: first.token, body: { weight_kg: -80, age: '25' } });
  assert.equal(invalid.status, 400);
  assert.ok(invalid.data.fields.weight_kg);
  const firstMetric = await request('/api/profile/metrics', { method: 'POST', token: first.token, body: { weight_kg: 79.5, waist_cm: 84, notes: '<img src=x onerror=alert(1)>' } });
  assert.equal(firstMetric.status, 201);
  assert.equal(firstMetric.data.user.weight_kg, 79.5);
  assert.equal(firstMetric.data.user.height_cm, 180);
  assert.equal(firstMetric.data.metric.notes, '<img src=x onerror=alert(1)>');
  const secondMetric = await request('/api/profile/metrics', { method: 'POST', token: first.token, body: { weight_kg: 79.3, height_cm: 181 } });
  assert.equal(secondMetric.status, 201);
  const page = await request('/api/profile/metrics?limit=1&offset=0', { token: first.token });
  assert.equal(page.data.total, 2);
  assert.equal(page.data.has_more, true);
  assert.equal(page.data.metrics[0].id, secondMetric.data.metrics_id);
  assert.equal((await request('/api/profile/metrics?offset=-1', { token: first.token })).status, 400);
  assert.equal((await request('/api/profile/metrics?limit=100000', { token: first.token })).status, 400);
  assert.equal((await request('/api/profile/metrics', { token: second.token })).data.total, 0);
  assert.equal((await request(`/api/profile/metrics/${firstMetric.data.metrics_id}`, { method: 'DELETE', token: second.token })).status, 404);
  assert.equal((await request(`/api/profile/metrics/${firstMetric.data.metrics_id}`, { method: 'DELETE', token: first.token })).status, 200);
  assert.equal((await request('/api/profile', { token: first.token })).data.user.weight_kg, 79.3);
  assert.equal((await request('/api/profile', { method: 'PUT', token: first.token, body: { height_cm: null } })).data.user.height_cm, null);
});

test('nutrition and recommendations agree and reject malformed input', async (t) => {
  const { request, register } = await fixture(t);
  const { token } = await register();
  await request('/api/profile', { method: 'PUT', token, body: profile });
  const calculator = await request('/api/nutrition/calculate', { method: 'POST', token, body: profile });
  const recommendation = await request('/api/recommendations/generate', { method: 'POST', token, body: {} });
  assert.equal(calculator.status, 200);
  assert.equal(calculator.data.target_calories, 2298);
  assert.equal(recommendation.data.nutrition.goal_calories, calculator.data.target_calories);
  assert.deepEqual(recommendation.data.macros, calculator.data.macros);
  for (const changed of [{ weight_kg: -80 }, { weight_kg: '80' }, { activity_level: '__proto__' }, { goal: '<img>' }]) assert.equal((await request('/api/nutrition/calculate', { method: 'POST', token, body: { ...profile, ...changed } })).status, 400);
  assert.equal((await request('/api/nutrition/calculate', { method: 'POST', token, body: { weight_kg: 30, height_cm: 100, age: 100, gender: 'female', activity_level: 'sedentary', goal: 'cut' } })).status, 422);
});

test('chat is authenticated, uses the saved profile, and isolates persistent histories', async (t) => {
  const { request, register } = await fixture(t);
  const first = await register('first');
  const second = await register('second');
  await request('/api/profile', { method: 'PUT', token: first.token, body: profile });
  const result = await request('/api/chat', { method: 'POST', token: first.token, body: { message: 'Сколько калорий?', user_context: { weight_kg: 200 } } });
  assert.equal(result.status, 200);
  assert.equal(result.data.mode, 'offline');
  assert.match(result.data.response, /2298/);
  assert.equal((await request('/api/chat/history', { token: first.token })).data.messages.length, 2);
  assert.equal((await request('/api/chat/history', { token: second.token })).data.messages.length, 0);
  assert.equal((await request('/api/chat', { method: 'POST', token: first.token, body: { message: {} } })).status, 400);
  assert.equal((await request('/api/chat', { method: 'POST', token: first.token, body: { message: 'a'.repeat(2001) } })).status, 400);
  assert.equal((await request('/api/recommendations/chat', { method: 'POST', token: first.token, body: { message: 'привет' } })).status, 200);
  for (let index = 0; index < 11; index++) await request('/api/chat', { method: 'POST', token: first.token, body: { message: 'привет' } });
  assert.equal((await request('/api/chat/history', { token: first.token })).data.messages.length, 20);
  assert.equal((await request('/api/chat/history', { method: 'DELETE', token: second.token })).status, 200);
  assert.equal((await request('/api/chat/history', { token: first.token })).data.messages.length, 20);
  assert.equal((await request('/api/chat/history', { method: 'DELETE', token: first.token })).status, 200);
  assert.equal((await request('/api/chat/history', { token: first.token })).data.messages.length, 0);
});

test('LLM requests receive bounded own history and fall back safely on provider failure', async (t) => {
  const calls = [];
  const client = { chat: { completions: { async create(body) { calls.push(body); if (calls.length === 2) throw new Error('test-provider-secret-must-not-leak'); return { choices: [{ message: { content: 'Тестовый ответ модели.' } }] }; } } } };
  const { request, register } = await fixture(t, { client });
  const { token } = await register();
  await request('/api/profile', { method: 'PUT', token, body: profile });
  const ai = await request('/api/chat', { method: 'POST', token, body: { message: 'привет' } });
  assert.equal(ai.data.mode, 'llm');
  assert.equal(ai.data.response, 'Тестовый ответ модели.');
  const context = JSON.parse(calls[0].messages[1].content);
  assert.equal(context.nutrition.target_calories, 2298);
  assert.equal(context.profile.email, undefined);
  assert.equal(context.profile.password_hash, undefined);
  const fallback = await request('/api/chat', { method: 'POST', token, body: { message: 'привет' } });
  assert.equal(fallback.data.mode, 'offline');
  assert.equal(fallback.data.fallback, true);
  assert.ok(!JSON.stringify(fallback.data).includes('test-provider-secret'));
  assert.equal(calls[1].messages.length, 5);
});

test('expired or wrong-algorithm tokens are rejected; API errors remain JSON', async (t) => {
  const { request, register, config } = await fixture(t);
  const { user } = await register();
  for (const token of [jwt.sign({}, config.secret, { subject: String(user.id), issuer: 'tren', audience: 'tren-web', expiresIn: -1 }), jwt.sign({}, config.secret, { subject: String(user.id), issuer: 'tren', audience: 'tren-web', algorithm: 'HS384' })]) assert.equal((await request('/api/profile', { token })).status, 401);
  assert.equal((await request('/api/unknown')).status, 404);
  assert.equal((await request('/api/auth/login', { method: 'POST', body: '{invalid' })).status, 400);
  assert.equal((await request('/api/auth/login', { method: 'POST', body: { padding: 'x'.repeat(18000) } })).status, 413);
});

test('failed authentication is rate limited', async (t) => {
  const { request } = await fixture(t, { rateLimits: { auth: 2 } });
  const options = { method: 'POST', body: { email: 'nobody@example.test', password: 'test-password' } };
  assert.equal((await request('/api/auth/login', options)).status, 401);
  assert.equal((await request('/api/auth/login', options)).status, 401);
  const blocked = await request('/api/auth/login', options);
  assert.equal(blocked.status, 429);
  assert.equal(blocked.data.code, 'RATE_LIMITED');
});

test('demo mode uses synthetic in-memory data and has a dedicated sign-in', async (t) => {
  const { request } = await fixture(t, { demo: true });
  const config = await request('/api/config');
  assert.equal(config.data.demo, true);
  assert.equal(config.data.assistant_mode, 'offline');
  const demo = await request('/api/auth/demo', { method: 'POST', body: {} });
  assert.equal(demo.status, 200);
  const metrics = await request('/api/profile/metrics', { token: demo.data.token });
  assert.equal(metrics.data.total, 18);
  assert.ok(metrics.data.metrics.every((metric) => metric.notes === 'Демонстрационные данные'));
});
