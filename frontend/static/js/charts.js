import { state } from './state.js';
import { METRICS, icon, escapeHTML, empty, date, number } from './ui.js';

let library;
function chartLibrary() {
  if (window.Chart) return Promise.resolve(window.Chart);
  if (!library) library = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = '/vendor/chart.umd.js';
    script.onload = () => resolve(window.Chart);
    script.onerror = () => { library = null; script.remove(); reject(new Error('Не удалось загрузить график. Обновите страницу.')); };
    document.head.appendChild(script);
  });
  return library;
}

export function trendChart(container, { large = false } = {}) {
  let chart;
  let destroyed = false;
  let drawVersion = 0;
  container.innerHTML = `<div class="card-header"><div><h2>Динамика показателей</h2><p>Тенденция важнее одного измерения</p></div><div class="controls"><label class="sr-only" for="trend-metric">Показатель графика</label><select class="compact-select" id="trend-metric">${Object.entries(METRICS).map(([key, [label]]) => `<option value="${key}" ${state.trendMetric === key ? 'selected' : ''}>${label}</option>`).join('')}</select><div class="segmented" aria-label="Период графика">${[[30, '30 дней'], [90, '90 дней'], [0, 'Всё время']].map(([days, label]) => `<button type="button" data-days="${days}" aria-pressed="${state.trendPeriod === days}">${label}</button>`).join('')}</div></div></div><div class="chart-wrap ${large ? 'large' : ''}"><canvas role="img" aria-label="График показателей"></canvas></div><div class="chart-empty" hidden></div><div class="chart-summary" aria-live="polite"></div>${state.metricsHasMore ? `<p class="field-hint" style="margin-top:12px">График построен по ${state.metrics.length} последним замерам из ${state.metricsTotal}. Более ранние можно загрузить в <a class="text-link" href="#/progress">истории замеров</a>.</p>` : ''}`;
  const canvas = container.querySelector('canvas');
  const wrap = container.querySelector('.chart-wrap');
  const emptyTarget = container.querySelector('.chart-empty');
  const summary = container.querySelector('.chart-summary');
  async function draw() {
    const version = ++drawVersion;
    chart?.destroy();
    chart = null;
    const metric = state.trendMetric;
    const [label, unit] = METRICS[metric];
    const cutoff = new Date();
    cutoff.setHours(0, 0, 0, 0);
    cutoff.setDate(cutoff.getDate() - state.trendPeriod + 1);
    const entries = state.metrics.filter((row) => row[metric] !== null && row[metric] !== undefined && (!state.trendPeriod || new Date(row.recorded_at) >= cutoff)).toSorted((a, b) => new Date(a.recorded_at) - new Date(b.recorded_at) || a.id - b.id);
    container.querySelectorAll('[data-days]').forEach((button) => button.setAttribute('aria-pressed', String(Number(button.dataset.days) === state.trendPeriod)));
    const delta = entries.length > 1 ? entries.at(-1)[metric] - entries[0][metric] : null;
    summary.innerHTML = `<span>${entries.length ? `${label}: ${number(entries.at(-1)[metric])} ${unit}` : 'Нет измерений за период'}</span><span>${delta === null ? `${entries.length} ${entries.length === 1 ? 'замер' : 'замеров'}` : `Изменение: ${delta > 0 ? '+' : ''}${number(delta)} ${unit} · ${entries.length} замеров`}</span>`;
    canvas.setAttribute('aria-label', `${label}. ${summary.textContent}. Точные значения доступны в таблице замеров.`);
    wrap.hidden = !entries.length;
    emptyTarget.hidden = Boolean(entries.length);
    if (!entries.length) {
      emptyTarget.innerHTML = empty('Пока нет данных для графика', 'Добавьте замер с этим показателем или выберите другой период.');
      return;
    }
    try {
      const Chart = await chartLibrary();
      if (destroyed || version !== drawVersion) return;
      chart = new Chart(canvas, {
        type: 'line',
        data: {
          labels: entries.map((row) => date(row.recorded_at)),
          datasets: [{
            data: entries.map((row) => row[metric]),
            borderColor: '#e87c49', borderWidth: 2.5, tension: .24,
            fill: true,
            backgroundColor(context) {
              const gradient = context.chart.ctx.createLinearGradient(0, 0, 0, context.chart.height || 240);
              gradient.addColorStop(0, '#f4a27830');
              gradient.addColorStop(1, '#f4a27802');
              return gradient;
            },
            pointRadius: entries.length > 15 ? 0 : 3.5,
            pointHoverRadius: 5, pointBackgroundColor: '#fff', pointBorderColor: '#e87c49', pointBorderWidth: 2,
          }],
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          animation: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? false : { duration: 450 },
          interaction: { intersect: false, mode: 'index' },
          layout: { padding: { top: 12, right: 5 } },
          plugins: {
            legend: { display: false },
            tooltip: { backgroundColor: '#293d30', padding: 12, cornerRadius: 8, displayColors: false, callbacks: { title: (items) => date(entries[items[0].dataIndex].recorded_at, { year: 'numeric' }), label: (item) => `${label}: ${number(item.parsed.y)} ${unit}` } },
          },
          scales: {
            x: { grid: { display: false }, border: { display: false }, ticks: { color: '#8a958b', font: { size: 10 }, maxTicksLimit: 6, maxRotation: 0 } },
            y: { border: { display: false }, grid: { color: '#f0f3ec', drawTicks: false }, ticks: { color: '#8a958b', font: { size: 10 }, padding: 12, maxTicksLimit: 5, callback: (value) => `${number(value)} ${unit}` } },
          },
        },
      });
    } catch (error) {
      if (destroyed) return;
      wrap.hidden = true;
      emptyTarget.hidden = false;
      emptyTarget.innerHTML = `<div class="error-state"><p>${escapeHTML(error.message)}</p><button class="button small" data-chart-retry>${icon('refresh')}Повторить</button></div>`;
      emptyTarget.querySelector('[data-chart-retry]').onclick = draw;
    }
  }
  container.querySelector('#trend-metric').onchange = (event) => { state.trendMetric = event.target.value; draw(); };
  container.querySelectorAll('[data-days]').forEach((button) => { button.onclick = () => { state.trendPeriod = Number(button.dataset.days); draw(); }; });
  draw();
  return () => { destroyed = true; drawVersion++; chart?.destroy(); };
}
