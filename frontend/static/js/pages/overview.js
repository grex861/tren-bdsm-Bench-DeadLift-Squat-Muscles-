import { state, completeProfile } from '../state.js';
import { loadMetrics, loadPlan } from '../data.js';
import { icon, number, date, escapeHTML, loading, showError, GOALS } from '../ui.js';
import { pageHeader, nutritionCard } from '../components.js';
import { trendChart } from '../charts.js';
import { measurementsTable } from '../metrics.js';

export async function overview(context) {
  const { view, signal, refresh } = context;
  view.innerHTML = loading();
  try {
    await Promise.all([loadMetrics(), loadPlan()]);
    if (signal.aborted) return;
    const user = state.user;
    const recent = state.metrics.filter((row) => Date.now() - new Date(row.recorded_at).getTime() <= 30 * 86400000).toSorted((a, b) => new Date(a.recorded_at) - new Date(b.recorded_at) || a.id - b.id);
    const delta = recent.length > 1 ? recent.at(-1).weight_kg - recent[0].weight_kg : null;
    const waist = state.metrics.find((row) => row.waist_cm !== null);
    const stat = (title, value, unit, symbol, foot) => `<article class="card stat-card"><div class="stat-top"><span>${title}</span><span class="stat-icon">${icon(symbol)}</span></div><div class="stat-value">${value}<small>${unit}</small></div><div class="stat-foot">${foot}</div></article>`;
    view.innerHTML = `${pageHeader(`Привет, ${user.username}!`, 'Хорошая форма начинается с небольших шагов.', `<button class="icon-button" data-refresh aria-label="Обновить данные">${icon('refresh')}</button>`)}${!completeProfile() || state.planError ? `<div class="notice">${escapeHTML(state.planError || 'Заполни вес, рост, возраст и пол для формулы — питание и рекомендации станут персональными.')} <a href="#/profile">Открыть профиль</a></div>` : ''}<section class="welcome-banner" aria-label="Твоя цель"><div><div class="eyebrow">КАЖДЫЙ ШАГ ИМЕЕТ ЗНАЧЕНИЕ</div><h2>Держи фокус.<br>Следи за прогрессом.</h2><p>Твои данные, твоя цель и понятная картина изменений.</p></div><div class="banner-label"><span>ТВОЯ ТЕКУЩАЯ ЦЕЛЬ</span><strong>${escapeHTML(GOALS[user.goal])}</strong><small>В своём темпе. Каждый день.</small></div></section><div class="stats-grid">${stat('Текущий вес', number(user.weight_kg), 'кг', 'weight', delta === null ? 'Из текущего профиля' : `${icon('chart')}<span class="change">${delta > 0 ? '+' : ''}${number(delta)} кг</span><span>за 30 дней по замерам</span>`)}${stat('Обхват талии', number(waist?.waist_cm), 'см', 'tape', waist ? `Последний замер · ${date(waist.recorded_at)}` : 'Добавь в следующий замер')}${stat('Питание на день', number(state.plan?.target_calories, 0), 'ккал', 'fire', state.plan ? 'Ориентир под твою цель' : 'Заполни данные профиля')}${stat('Записано замеров', number(state.metricsTotal, 0), '', 'calendar', state.metrics.length ? `Последний · ${date(state.metrics[0].recorded_at)}` : 'Начни с первого замера')}</div><div class="overview-grid"><section class="card" id="overview-chart" aria-label="График прогресса"></section><section class="card nutrition-card">${nutritionCard(state.plan)}</section></div><section class="card"><div class="card-header"><div><h2>Последние замеры</h2><p>Небольшие изменения складываются в результат</p></div><a class="text-link" href="#/progress">Все замеры ${icon('arrow')}</a></div><div id="recent-metrics"></div></section>`;
    view.querySelector('[data-refresh]').onclick = () => { state.metricsLoaded = false; state.planLoaded = false; refresh(); };
    measurementsTable(view.querySelector('#recent-metrics'), { compact: true });
    return trendChart(view.querySelector('#overview-chart'));
  } catch (error) { if (!signal.aborted) showError(view, error, refresh); }
}
