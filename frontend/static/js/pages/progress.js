import { state } from '../state.js';
import { loadMetrics, loadMoreMetrics } from '../data.js';
import { icon, loading, showError } from '../ui.js';
import { pageHeader } from '../components.js';
import { trendChart } from '../charts.js';
import { measurementsTable } from '../metrics.js';

export async function progress({ view, signal, refresh }) {
  view.innerHTML = loading();
  let cleanup;
  try {
    await loadMetrics();
    if (signal.aborted) return;
    view.innerHTML = `${pageHeader('Прогресс', 'Сравнивай показатели, замечай тенденции и сохраняй важное.', `<button class="icon-button" data-refresh aria-label="Обновить историю">${icon('refresh')}</button>`)}<section class="card" id="progress-chart"></section><section class="card" style="margin-top:24px"><div class="card-header"><div><h2>История замеров</h2><p>Новый замер обновляет вес и рост в профиле. Удаление их не откатывает.</p></div><button class="button small" data-add>${icon('plus')}Новый замер</button></div><div id="metrics-table"></div></section>`;
    view.querySelector('[data-refresh]').onclick = () => { state.metricsLoaded = false; refresh(); };
    view.querySelector('[data-add]').onclick = () => document.getElementById('header-add').click();
    const paintChart = () => { cleanup?.(); cleanup = trendChart(view.querySelector('#progress-chart'), { large: true }); };
    paintChart();
    measurementsTable(view.querySelector('#metrics-table'), {
      onChanged: refresh,
      onMore: async () => { await loadMoreMetrics(); if (!signal.aborted) paintChart(); },
      isActive: () => !signal.aborted,
    });
    return () => cleanup?.();
  } catch (error) { if (!signal.aborted) showError(view, error, refresh); }
}
