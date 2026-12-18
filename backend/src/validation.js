const { HttpError } = require('./errors');

const PROFILE_RULES = {
  weight_kg: { min: 30, max: 300, label: 'Вес', nullable: true },
  height_cm: { min: 100, max: 250, label: 'Рост', nullable: true },
  age: { min: 18, max: 100, integer: true, label: 'Возраст', nullable: true },
  gender: { values: ['male', 'female'], label: 'Пол для формулы', nullable: true },
  goal: { values: ['maintenance', 'cut', 'bulk'], label: 'Цель' },
  activity_level: { values: ['sedentary', 'light', 'moderate', 'active', 'very_active'], label: 'Активность' },
};
const METRIC_RULES = {
  weight_kg: { ...PROFILE_RULES.weight_kg, nullable: false },
  height_cm: PROFILE_RULES.height_cm,
  body_fat_percent: { min: 3, max: 65, label: 'Процент жира', nullable: true },
  chest_cm: { min: 30, max: 250, label: 'Грудь', nullable: true },
  waist_cm: { min: 30, max: 250, label: 'Талия', nullable: true },
  hips_cm: { min: 30, max: 250, label: 'Бёдра', nullable: true },
  biceps_cm: { min: 10, max: 100, label: 'Бицепс', nullable: true },
  thighs_cm: { min: 20, max: 150, label: 'Бедро', nullable: true },
  notes: { text: true, maxLength: 500, label: 'Заметка', nullable: true },
};

function objectBody(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new HttpError(400, 'Ожидается JSON-объект.');
  return value;
}

function validateFields(body, rules, required = []) {
  objectBody(body);
  const fields = {};
  const result = {};
  for (const [name, rule] of Object.entries(rules)) {
    const value = body[name];
    if (value === undefined) {
      if (required.includes(name)) fields[name] = `${rule.label}: заполните поле.`;
      continue;
    }
    if (value === null && rule.nullable && !required.includes(name)) {
      result[name] = null;
      continue;
    }
    if (rule.values) {
      if (!rule.values.includes(value)) fields[name] = `${rule.label}: выберите допустимое значение.`;
    } else if (rule.text) {
      if (typeof value !== 'string' || value.length > rule.maxLength) fields[name] = `${rule.label}: не более ${rule.maxLength} символов.`;
    } else if (typeof value !== 'number' || !Number.isFinite(value) || value < rule.min || value > rule.max || (rule.integer && !Number.isInteger(value))) {
      fields[name] = `${rule.label}: ${rule.integer ? 'целое число ' : ''}от ${rule.min} до ${rule.max}.`;
    }
    result[name] = typeof value === 'string' && rule.text ? value.trim() : value;
  }
  if (Object.keys(fields).length) throw new HttpError(400, 'Проверьте заполненные поля.', fields, 'VALIDATION_ERROR');
  return result;
}

function nutritionInput(body) {
  return validateFields({ goal: 'maintenance', activity_level: 'moderate', ...objectBody(body) }, PROFILE_RULES, Object.keys(PROFILE_RULES));
}

function credentials(body, register = false) {
  objectBody(body);
  const fields = {};
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fields.email = 'Введите корректный email.';
  const password = body.password;
  if (typeof password !== 'string' || password.length < (register ? 8 : 1) || Buffer.byteLength(password, 'utf8') > 72) {
    fields.password = register ? 'Пароль: от 8 символов, не более 72 байт.' : 'Введите пароль длиной не более 72 байт.';
  }
  let username;
  if (register) {
    username = typeof body.username === 'string' ? body.username.trim() : '';
    if (!/^[\p{L}\p{N}_ -]{3,40}$/u.test(username)) fields.username = 'Имя: 3–40 букв, цифр, пробелов, дефисов или подчёркиваний.';
  }
  if (Object.keys(fields).length) throw new HttpError(400, 'Проверьте заполненные поля.', fields, 'VALIDATION_ERROR');
  return { email, password, username };
}

function integerParam(value, fallback, min, max, name) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) < min || Number(value) > max) {
    throw new HttpError(400, `${name}: допустимы целые числа от ${min} до ${max}.`);
  }
  return Number(value);
}

module.exports = { PROFILE_RULES, METRIC_RULES, objectBody, validateFields, nutritionInput, credentials, integerParam };
