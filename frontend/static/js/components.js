import { field, icon, number, escapeHTML, GOALS, ACTIVITIES } from './ui.js';

export const pageHeader = (title, description, action = '') => `<div class="page-header"><div><div class="eyebrow">ТВОЁ ЛИЧНОЕ ПРОСТРАНСТВО</div><h1>${escapeHTML(title)}</h1><p>${escapeHTML(description)}</p></div>${action}</div>`;

export function bodyFields(user, prefix, required = false) {
  return field({ name: 'weight_kg', prefix, label: 'Вес, кг', value: user.weight_kg, min: 30, max: 300, required }) +
    field({ name: 'height_cm', prefix, label: 'Рост, см', value: user.height_cm, min: 100, max: 250, required }) +
    field({ name: 'age', prefix, label: 'Возраст, лет', value: user.age, min: 18, max: 100, step: '1', required, hint: 'Расчёт предназначен для взрослых' }) +
    field({ name: 'gender', prefix, label: 'Пол для формулы', value: user.gender, options: { male: 'Мужской', female: 'Женский' }, required });
}

export function goalFields(user, prefix) {
  return field({ name: 'goal', prefix, label: 'Цель', value: user.goal || 'maintenance', options: GOALS, required: true }) + field({ name: 'activity_level', prefix, label: 'Уровень активности', value: user.activity_level || 'moderate', options: ACTIVITIES, required: true });
}

export function macroMarkup(plan) {
  const macros = [
    ['Белки', plan.macros.protein, 4, '#ee9b6b'],
    ['Жиры', plan.macros.fats, 9, '#8fa584'],
    ['Углеводы', plan.macros.carbs, 4, '#dec68f'],
  ];
  return `<div class="macro-stack" aria-hidden="true">${macros.map(([, value, factor, color]) => `<span style="--share:${value * factor / plan.macro_calories * 100}%;--color:${color}"></span>`).join('')}</div>${macros.map(([label, value, , color]) => `<div class="macro-row"><span class="macro-dot" style="--color:${color}" aria-hidden="true"></span><span>${label}</span><strong>${number(value, 0)} г</strong></div>`).join('')}`;
}

export function nutritionCard(plan) {
  if (!plan) return `<div class="card-header"><div><h2>Ориентиры на день</h2><p>Питание начинается с твоих данных</p></div><span class="stat-icon">${icon('leaf')}</span></div><p class="muted small-text">Заполни профиль, чтобы получить ориентир по калориям и макронутриентам.</p><a class="text-link" href="#/profile">Заполнить профиль ${icon('arrow')}</a>`;
  return `<div class="card-header"><div><h2>Ориентиры на день</h2><p>Цель: ${escapeHTML(GOALS[plan.goal].toLowerCase())}</p></div><span class="stat-icon">${icon('leaf')}</span></div><div class="calorie-number">${number(plan.target_calories, 0)} <small>ккал</small></div><div class="muted small-text">Расчётная цель · не дневник приёмов пищи</div>${macroMarkup(plan)}<a class="text-link" href="#/nutrition">Посмотреть расчёт ${icon('arrow')}</a>`;
}
