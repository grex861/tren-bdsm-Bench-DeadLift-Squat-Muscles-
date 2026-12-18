const { test } = require('node:test');
const assert = require('node:assert/strict');
const { calculateNutrition } = require('../src/services/nutrition');
const { nutritionInput } = require('../src/validation');
const { offlineReply } = require('../src/services/coach');
const { loadConfig } = require('../src/config');

const profile = { weight_kg: 80, height_cm: 180, age: 25, gender: 'male', activity_level: 'moderate' };

test('nutrition uses one formula and a real deficit or surplus', () => {
  for (const [goal, target] of [['maintenance', 2798], ['cut', 2298], ['bulk', 3298]]) {
    const plan = calculateNutrition(nutritionInput({ ...profile, goal }));
    assert.equal(plan.bmr, 1805);
    assert.equal(plan.tdee, 2798);
    assert.equal(plan.target_calories, target);
    assert.ok(Math.abs(plan.macro_calories - target) <= 2);
    assert.ok(Object.values(plan.macros).every((number) => number >= 0));
  }
  assert.equal(calculateNutrition({ ...profile, gender: 'female' }).bmr, 1639);
});

test('nutrition rejects invalid types, ranges, enums, and impossible estimates', () => {
  for (const changed of [{ weight_kg: -1 }, { weight_kg: '80' }, { weight_kg: NaN }, { age: 12 }, { age: 25.5 }, { gender: 'invalid' }, { activity_level: '__proto__' }, { goal: '<img>' }, { height_cm: null }]) {
    assert.throws(() => nutritionInput({ ...profile, ...changed }), { status: 400 });
  }
  assert.throws(() => calculateNutrition({ weight_kg: 30, height_cm: 100, age: 100, gender: 'female', goal: 'cut', activity_level: 'sedentary' }), { status: 422 });
});

test('offline coach recognizes Russian and shares the nutrition calculation', () => {
  assert.match(offlineReply('привет', { username: 'Александр' }), /Привет, Александр/);
  assert.match(offlineReply('Сколько калорий?', { ...profile, goal: 'cut' }), /2298/);
  assert.match(offlineReply('How much protein?', { ...profile, goal: 'cut' }), /2298/);
  assert.match(offlineReply('Сколько калорий?', {}), /заполните/);
  assert.match(offlineReply('Болит колено', profile), /врачом/);
  assert.equal(offlineReply('Как отслеживать прогресс?', profile), offlineReply('Как отслеживать прогресс?', profile));
});

test('startup rejects missing or placeholder secrets before opening a database', () => {
  for (const secret of [undefined, '', 'short', 'your-secret-key-change-in-production']) assert.throws(() => loadConfig({ JWT_SECRET: secret }), /JWT_SECRET/);
  assert.throws(() => loadConfig({ JWT_SECRET: 'test-only-long-secret-value-for-config', TRUST_PROXY: 'true' }), /TRUST_PROXY/);
  assert.throws(() => loadConfig({ JWT_SECRET: 'test-only-long-secret-value-for-config', PORT: 'bad' }), /PORT/);
  const demo = loadConfig({ DEMO_MODE: 'true', OPENAI_API_KEY: 'test-not-a-real-key' });
  assert.equal(demo.databasePath, ':memory:');
  assert.equal(demo.apiKey, null);
  assert.equal(loadConfig({ JWT_SECRET: 'test-only-long-secret-value-for-config', OPENAI_API_MODEL: 'configured-model' }).model, 'configured-model');
});
