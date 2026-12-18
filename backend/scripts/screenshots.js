const { chromium, devices } = require('@playwright/test');
const fs = require('node:fs/promises');
const path = require('node:path');
const { createApp } = require('../src/app');
const { loadConfig } = require('../src/config');

async function capture() {
  const app = await createApp({ config: loadConfig({ DEMO_MODE: 'true' }) });
  const server = await new Promise((resolve) => {
    const running = app.listen(0, '127.0.0.1', () => resolve(running));
  });
  let browser;
  try {
    const folder = path.resolve(__dirname, '..', '..', 'docs', 'images');
    await fs.mkdir(folder, { recursive: true });
    browser = await chromium.launch();
    const baseURL = `http://127.0.0.1:${server.address().port}`;
    const context = await browser.newContext({ baseURL, viewport: { width: 1440, height: 1050 }, locale: 'ru-RU', timezoneId: 'Europe/Moscow', reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto('/#/welcome');
    await page.screenshot({ path: path.join(folder, 'welcome.png'), fullPage: true });
    await page.getByRole('button', { name: /Посмотреть демо/ }).click();
    await chartReady(page);
    await page.screenshot({ path: path.join(folder, 'dashboard.png'), fullPage: true });
    await page.locator('[data-route="nutrition"]').click();
    await page.locator('[data-target-calories]').waitFor();
    await page.screenshot({ path: path.join(folder, 'nutrition.png'), fullPage: true });
    await page.locator('[data-route="coach"]').click();
    await page.getByLabel('Сообщение тренеру').fill('Сколько калорий мне нужно?');
    await page.getByRole('button', { name: 'Отправить сообщение' }).click();
    await page.locator('.message.assistant').filter({ hasText: 'ккал' }).waitFor();
    await page.screenshot({ path: path.join(folder, 'coach.png'), fullPage: true });
    const mobile = await browser.newContext({ ...devices['Pixel 7'], baseURL, viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, locale: 'ru-RU', timezoneId: 'Europe/Moscow', reducedMotion: 'reduce' });
    const phone = await mobile.newPage();
    await phone.goto('/#/welcome');
    await phone.getByRole('button', { name: /Посмотреть демо/ }).click();
    await chartReady(phone);
    await phone.screenshot({ path: path.join(folder, 'mobile.png'), fullPage: true });
    console.log('Captured five screenshots from isolated synthetic demo data in docs/images.');
  } finally {
    await browser?.close();
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    await app.locals.close();
  }
}

async function chartReady(page) {
  await page.waitForFunction(() => {
    const canvas = globalThis.document.querySelector('canvas');
    return canvas && globalThis.Chart?.getChart(canvas);
  });
  await page.evaluate(() => new Promise((resolve) => globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(resolve))));
}

capture().catch((error) => { console.error(error.message); process.exitCode = 1; });
