const { test, expect } = require('@playwright/test');
const { randomUUID } = require('node:crypto');

const errors = new WeakMap();
test.beforeEach(({ page }) => {
  const messages = [];
  errors.set(page, messages);
  page.on('pageerror', (error) => messages.push(error.message));
  page.on('console', (message) => { if (/violates.*Content Security Policy/i.test(message.text())) messages.push(message.text()); });
});
test.afterEach(({ page }) => expect(errors.get(page)).toEqual([]));

async function demo(page) {
  await page.goto('/#/welcome');
  await page.getByRole('button', { name: /Посмотреть демо/ }).click();
  await expect(page.getByRole('heading', { name: /Привет,/ })).toBeVisible();
}

async function account(page, complete = true) {
  const name = `user-${randomUUID().slice(0, 8)}`;
  const registered = await page.request.post('/api/auth/register', { data: { username: name, email: `${name}@example.test`, password: 'browser-test-password' } });
  expect(registered.status()).toBe(201);
  const session = await registered.json();
  if (complete) {
    const updated = await page.request.put('/api/profile', { headers: { Authorization: `Bearer ${session.token}` }, data: { weight_kg: 80, height_cm: 180, age: 25, gender: 'male', goal: 'cut', activity_level: 'moderate' } });
    expect(updated.status()).toBe(200);
  }
  await page.addInitScript((token) => globalThis.localStorage.setItem('tren_token', token), session.token);
  await page.goto('/#/dashboard');
  await expect(page.getByRole('heading', { name: new RegExp(name) })).toBeVisible();
  return session;
}

async function navigate(page, route, heading) {
  await page.locator(`[data-route="${route}"]`).click();
  await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
}

test('demo dashboard renders a real chart with local assets and fits a narrow screen', async ({ page }) => {
  const external = [];
  page.on('request', (request) => { if (new URL(request.url()).origin !== 'http://127.0.0.1:5187') external.push(request.url()); });
  await demo(page);
  await expect(page.locator('#demo-banner')).toBeVisible();
  await expect.poll(() => page.locator('canvas').evaluate((canvas) => globalThis.Chart?.getChart(canvas)?.data.datasets[0].data.length || 0)).toBeGreaterThan(0);
  await expect(page.locator('[data-route="dashboard"]')).toHaveAttribute('aria-current', 'page');
  await page.setViewportSize({ width: 360, height: 800 });
  expect(await page.evaluate(() => globalThis.document.documentElement.scrollWidth <= globalThis.innerWidth)).toBe(true);
  await expect(page.locator('canvas')).toBeVisible();
  expect(external).toEqual([]);
});

test('registration and profile saving produce a persistent, consistent nutrition target', async ({ page }) => {
  const name = `new-${randomUUID().slice(0, 8)}`;
  await page.goto('/#/register');
  await page.getByLabel('Как к тебе обращаться').fill(name);
  await page.getByRole('textbox', { name: 'Email', exact: true }).fill(`${name}@example.test`);
  await page.getByLabel(/^Пароль/).fill('browser-test-password');
  await page.getByRole('button', { name: 'Создать аккаунт', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Профиль', exact: true })).toBeVisible();
  await page.getByLabel('Вес, кг', { exact: true }).fill('80');
  await page.getByLabel('Рост, см', { exact: true }).fill('180');
  await page.getByLabel('Возраст, лет').fill('25');
  await page.getByLabel('Пол для формулы').selectOption('male');
  await page.getByRole('combobox', { name: 'Цель', exact: true }).selectOption('cut');
  await page.getByRole('button', { name: 'Сохранить изменения' }).click();
  await expect(page.getByRole('button', { name: 'Сохранить изменения' })).toBeDisabled();
  await expect(page.locator('.form-status')).toHaveText('Все изменения сохранены');
  await page.reload();
  await expect(page.getByLabel('Вес, кг', { exact: true })).toHaveValue('80');
  await navigate(page, 'nutrition', 'Питание');
  await expect(page.locator('[data-target-calories]')).toHaveText(/2\s*298\s*ккал/);
});

test('measurement CRUD updates the profile and renders hostile notes as text', async ({ page }) => {
  const session = await account(page);
  await page.getByRole('button', { name: 'Добавить замер', exact: true }).first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByLabel('Вес, кг')).toBeFocused();
  await dialog.getByLabel('Вес, кг').fill('79.5');
  await dialog.getByLabel('Талия, см').fill('84.5');
  const note = '<img src=x onerror="globalThis.__xss=true">';
  await dialog.getByLabel('Заметка', { exact: true }).fill(note);
  await dialog.getByRole('button', { name: 'Добавить замер', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await navigate(page, 'progress', 'Прогресс');
  await expect(page.locator('tbody tr:visible')).toHaveCount(1);
  await expect(page.locator('.note-cell')).toHaveText(note);
  expect(await page.evaluate(() => globalThis.__xss)).toBeUndefined();
  await page.getByRole('button', { name: /Подробнее о замере от/ }).click();
  await expect(page.locator('.metric-detail-row .metric-note')).toBeVisible();
  await expect(page.locator('.metric-detail-row .metric-note')).toHaveText(note);
  await page.getByRole('button', { name: /Удалить замер от/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Удалить', exact: true }).click();
  await expect(page.getByText('Первый замер — точка отсчёта')).toBeVisible();
  const profile = await page.request.get('/api/profile', { headers: { Authorization: `Bearer ${session.token}` } });
  expect((await profile.json()).user.weight_kg).toBe(79.5);
});

test('chart controls use cached measurements and native history restores the route', async ({ page }) => {
  let requests = 0;
  page.on('request', (request) => { if (request.url().includes('/api/profile/metrics')) requests++; });
  await demo(page);
  await expect.poll(() => page.locator('canvas').evaluate((canvas) => Boolean(globalThis.Chart?.getChart(canvas)))).toBe(true);
  const count = requests;
  await page.getByLabel('Показатель графика').selectOption('waist_cm');
  await page.getByRole('button', { name: '90 дней', exact: true }).click();
  await expect(page.locator('canvas')).toHaveAttribute('aria-label', /Талия/);
  expect(requests).toBe(count);
  await navigate(page, 'progress', 'Прогресс');
  expect(requests).toBe(count);
  await page.goBack();
  await expect(page.getByRole('heading', { name: /Привет,/ })).toBeVisible();
});

test('navigation during a delayed request is safe and unsaved profile changes can be kept', async ({ page }) => {
  await page.route('**/api/profile/metrics?*', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    try { await route.continue(); } catch { /* The page can close after this test. */ }
  });
  await page.goto('/#/welcome');
  await page.getByRole('button', { name: /Посмотреть демо/ }).click();
  await navigate(page, 'profile', 'Профиль');
  const nextAge = String(Number(await page.getByLabel('Возраст, лет').inputValue()) + 1);
  await page.getByLabel('Возраст, лет').fill(nextAge);
  await page.locator('[data-route="progress"]').click();
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'Уйти без сохранения?' })).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Отмена', exact: true }).click();
  await expect(page).toHaveURL(/#\/profile$/);
  await expect(page.getByLabel('Возраст, лет')).toHaveValue(nextAge);
  await page.getByRole('button', { name: 'Сохранить изменения' }).click();
  await expect(page.getByRole('button', { name: 'Сохранить изменения' })).toBeDisabled();
  await navigate(page, 'progress', 'Прогресс');
});

test('an expired session clears private state and returns to login', async ({ page }) => {
  await account(page);
  await page.route('**/api/profile/metrics?*', (route) => route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ error: 'Сессия истекла.', code: 'SESSION_EXPIRED' }) }));
  await page.getByRole('button', { name: 'Обновить данные' }).click();
  await expect(page.getByRole('heading', { name: 'С возвращением.' })).toBeVisible();
  expect(await page.evaluate(() => globalThis.localStorage.getItem('tren_token'))).toBeNull();
  await expect(page.locator('#sidebar')).toBeHidden();
});

test('a failed metrics request offers a working retry', async ({ page }) => {
  await demo(page);
  let fail = true;
  await page.route('**/api/profile/metrics?*', (route) => {
    if (fail) { fail = false; return route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'Тестовая временная ошибка.' }) }); }
    return route.continue();
  });
  await page.getByRole('button', { name: 'Обновить данные' }).click();
  await expect(page.getByRole('heading', { name: 'Не удалось загрузить данные' })).toBeVisible();
  await page.getByRole('button', { name: 'Повторить', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Привет,/ })).toBeVisible();
});

test('chat survives navigation, keeps history, and does not reload the profile per message', async ({ page }) => {
  await account(page);
  await navigate(page, 'coach', 'Твой тренер');
  let profileRequests = 0;
  page.on('request', (request) => { if (new URL(request.url()).pathname === '/api/profile') profileRequests++; });
  await page.route('**/api/chat', async (route) => {
    const response = await route.fetch();
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.fulfill({ response });
  });
  await page.getByLabel('Сообщение тренеру').fill('Сколько калорий мне нужно?');
  await page.getByRole('button', { name: 'Отправить сообщение' }).click();
  await navigate(page, 'progress', 'Прогресс');
  await navigate(page, 'coach', 'Твой тренер');
  await expect(page.locator('.message.assistant').last()).toContainText('2298');
  expect(profileRequests).toBe(0);
  await page.reload();
  await expect(page.locator('.message.assistant').last()).toContainText('2298');
  await page.getByRole('button', { name: 'Очистить историю чата' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Очистить', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'С чего начнём?' })).toBeVisible();
});


test('logout and another login cannot reuse the previous account cache', async ({ page }) => {
  const first = await account(page);
  await page.request.post('/api/chat', { headers: { Authorization: `Bearer ${first.token}` }, data: { message: 'Private first account message' } });
  await navigate(page, 'coach', 'Твой тренер');
  await expect(page.locator('.message.user')).toContainText('Private first account message');
  const secondName = `next-${randomUUID().slice(0, 8)}`;
  const second = await page.request.post('/api/auth/register', { data: { username: secondName, email: `${secondName}@example.test`, password: 'browser-test-password' } });
  expect(second.status()).toBe(201);
  await navigate(page, 'profile', 'Профиль');
  await page.getByRole('button', { name: 'Выйти из аккаунта', exact: true }).last().click();
  await expect(page.getByRole('heading', { name: /Твой ритм/ })).toBeVisible();
  await page.locator('.guest-nav').getByRole('link', { name: 'Войти', exact: true }).click();
  await page.getByRole('textbox', { name: 'Email', exact: true }).fill(`${secondName}@example.test`);
  await page.getByLabel(/^Пароль/).fill('browser-test-password');
  await page.getByRole('button', { name: 'Войти в аккаунт', exact: true }).click();
  await expect(page.getByRole('heading', { name: new RegExp(secondName) })).toBeVisible();
  await navigate(page, 'coach', 'Твой тренер');
  await expect(page.getByRole('heading', { name: 'С чего начнём?' })).toBeVisible();
  await expect(page.locator('#view')).not.toContainText('Private first account message');
});

test('expiry while saving a profile cannot leave an obsolete unsaved-change guard', async ({ page }) => {
  await account(page);
  await navigate(page, 'profile', 'Профиль');
  await page.getByLabel('Возраст, лет').fill('26');
  await page.route('**/api/profile', (route) => route.request().method() === 'PUT'
    ? route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ error: 'Сессия истекла.', code: 'SESSION_EXPIRED' }) })
    : route.continue());
  await page.getByRole('button', { name: 'Сохранить изменения' }).click();
  await expect(page.getByRole('heading', { name: 'С возвращением.' })).toBeVisible();
  await page.getByRole('link', { name: 'Создать аккаунт', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Начнём с тебя.' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
