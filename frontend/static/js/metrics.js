import { api } from './api.js';
import { state, updateProfile } from './state.js';
import { icon, field, escapeHTML, number, date, empty, values, busy, formError, clearErrors, toast, confirmDialog, METRICS } from './ui.js';

const numericFields = ['weight_kg', 'height_cm', 'body_fat_percent', 'waist_cm', 'chest_cm', 'hips_cm', 'biceps_cm', 'thighs_cm'];

export function openMetricDialog({ onSaved, onDirty = () => {} }) {
  if (document.querySelector('.metric-dialog')) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'metric-dialog';
  dialog.setAttribute('aria-labelledby', 'metric-dialog-title');
  dialog.innerHTML = `<div class="dialog-heading"><div><div class="eyebrow">МАЛЕНЬКИЙ ШАГ ВПЕРЁД</div><h2 id="metric-dialog-title">Новый замер</h2><p>${date(new Date(), { year: 'numeric' })} · вес и рост обновятся в профиле</p></div><button class="icon-button" data-close aria-label="Закрыть окно">${icon('close')}</button></div><form id="metric-form"><div class="error-box form-error" role="alert" tabindex="-1" hidden></div><div class="form-grid">${field({ name: 'weight_kg', prefix: 'metric', label: 'Вес, кг', value: state.user.weight_kg, min: 30, max: 300, required: true })}${field({ name: 'height_cm', prefix: 'metric', label: 'Рост, см', value: state.user.height_cm, min: 100, max: 250 })}${field({ name: 'waist_cm', prefix: 'metric', label: 'Талия, см', min: 30, max: 250 })}${field({ name: 'body_fat_percent', prefix: 'metric', label: 'Доля жира, %', min: 3, max: 65 })}</div><details><summary>Другие измерения</summary><div class="form-grid">${[['chest_cm','Грудь, см',30,250],['hips_cm','Бёдра, см',30,250],['biceps_cm','Бицепс, см',10,100],['thighs_cm','Бедро, см',20,150]].map(([name,label,min,max]) => field({ name, label, min, max, prefix: 'metric' })).join('')}</div></details><div class="card-section">${field({ name: 'notes', prefix: 'metric', label: 'Заметка', type: 'textarea', placeholder: 'Самочувствие, условия замера или небольшая победа', hint: 'Необязательно · до 500 символов' })}</div><div class="form-actions"><button class="button" type="button" data-cancel>Отмена</button><button class="button primary" type="submit">${icon('plus')}Добавить замер</button></div></form>`;
  const form = dialog.querySelector('form');
  const button = form.querySelector('[type="submit"]');
  const initial = JSON.stringify(values(form, numericFields));
  let dirty = false;
  let saving = false;
  const updateDirty = () => { dirty = JSON.stringify(values(form, numericFields)) !== initial; onDirty(dirty); };
  form.addEventListener('input', updateDirty);
  form.addEventListener('change', updateDirty);
  const close = async () => {
    if (saving) return;
    if (dirty && !await confirmDialog({ title: 'Отменить новый замер?', message: 'Введённые данные не будут сохранены.', confirmLabel: 'Отменить замер' })) return;
    dialog.close();
  };
  dialog.querySelector('[data-close]').onclick = close;
  dialog.querySelector('[data-cancel]').onclick = close;
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); close(); });
  dialog.addEventListener('close', () => { onDirty(false); dialog.remove(); }, { once: true });
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (!form.reportValidity() || saving) return;
    clearErrors(form);
    saving = true;
    busy(button, true);
    dialog.querySelectorAll('[data-close], [data-cancel]').forEach((element) => { element.disabled = true; });
    try {
      const result = await api('/api/profile/metrics', { method: 'POST', body: values(form, numericFields) });
      updateProfile(result.user, true);
      dirty = false;
      onDirty(false);
      dialog.close();
      toast('Замер добавлен. Вес и рост в профиле обновлены.');
      onSaved();
    } catch (error) {
      formError(form, error);
    } finally {
      saving = false;
      busy(button, false);
      dialog.querySelectorAll('[data-close], [data-cancel]').forEach((element) => { element.disabled = false; });
    }
  };
  document.body.appendChild(dialog);
  dialog.showModal();
  form.elements.weight_kg.focus();
}

export function measurementsTable(container, { compact = false, onChanged, onMore, isActive = () => true } = {}) {
  let page = 0;
  const pageSize = compact ? 3 : 10;
  function render() {
    if (!state.metrics.length) {
      container.innerHTML = empty('Первый замер — точка отсчёта', 'Добавьте вес и другие показатели. Здесь появится история ваших изменений.', 'tape', `<button class="button primary small" data-add>${icon('plus')}Добавить замер</button>`);
      container.querySelector('[data-add]').onclick = () => document.getElementById('header-add').click();
      return;
    }
    page = Math.min(page, Math.max(0, Math.ceil(state.metrics.length / pageSize) - 1));
    const rows = state.metrics.slice(page * pageSize, (page + 1) * pageSize);
    container.innerHTML = `<div class="table-scroll"><table><caption class="sr-only">История замеров: дата, вес, талия, доля жира и заметка</caption><thead><tr><th scope="col">Дата</th><th scope="col">Вес</th><th scope="col">Талия</th><th scope="col" class="table-optional">Доля жира</th><th scope="col" class="table-optional">Заметка</th>${!compact ? '<th scope="col"><span class="sr-only">Действия</span></th>' : ''}</tr></thead><tbody>${rows.map((metric) => `<tr><td class="table-date">${date(metric.recorded_at, { year: 'numeric' })}${!compact ? `<button class="details-button" type="button" data-details="${metric.id}" aria-controls="metric-detail-${metric.id}" aria-expanded="false" aria-label="Подробнее о замере от ${escapeHTML(date(metric.recorded_at))}">Подробнее</button>` : ''}</td><td><strong>${number(metric.weight_kg)}</strong> <span class="muted">кг</span></td><td>${number(metric.waist_cm)}${metric.waist_cm !== null ? ' см' : ''}</td><td class="table-optional">${number(metric.body_fat_percent)}${metric.body_fat_percent !== null ? '%' : ''}</td><td class="note-cell table-optional">${escapeHTML(metric.notes || '—')}</td>${!compact ? `<td><button class="icon-button danger" data-delete="${metric.id}" aria-label="Удалить замер от ${escapeHTML(date(metric.recorded_at))}">${icon('trash')}</button></td>` : ''}</tr>${!compact ? `<tr class="metric-detail-row" id="metric-detail-${metric.id}" hidden><td colspan="6"><dl class="metric-details-grid">${Object.entries(METRICS).filter(([key]) => metric[key] !== null && metric[key] !== undefined).map(([key,[label,unit]]) => `<div><dt>${label}</dt><dd>${number(metric[key])} ${unit}</dd></div>`).join('')}${metric.height_cm ? `<div><dt>Рост</dt><dd>${number(metric.height_cm)} см</dd></div>` : ''}</dl>${metric.notes ? `<p class="metric-note">${escapeHTML(metric.notes)}</p>` : ''}</td></tr>` : ''}`.trim()).join('')}</tbody></table></div>${compact ? '' : `<div class="table-footer"><span>Показаны ${page * pageSize + 1}–${Math.min((page + 1) * pageSize, state.metrics.length)} из ${state.metricsTotal} замеров</span><div class="controls">${state.metricsHasMore ? '<button class="button small" data-more>Загрузить ещё</button>' : ''}<button class="button small" data-prev ${page === 0 ? 'disabled' : ''}>Назад</button><button class="button small" data-next ${(page + 1) * pageSize >= state.metrics.length ? 'disabled' : ''}>Далее</button></div></div>`}`;
    container.querySelector('[data-prev]')?.addEventListener('click', () => { page--; render(); });
    container.querySelector('[data-next]')?.addEventListener('click', () => { page++; render(); });
    container.querySelector('[data-more]')?.addEventListener('click', async (event) => {
      const button = event.currentTarget;
      busy(button, true, 'Загружаем…');
      try { await onMore(); if (isActive()) render(); }
      catch (error) { if (isActive()) toast(error.message, true); }
      finally { busy(button, false); }
    });
    container.querySelectorAll('[data-details]').forEach((button) => {
      button.onclick = () => {
        const detail = container.querySelector(`#metric-detail-${button.dataset.details}`);
        detail.hidden = !detail.hidden;
        button.setAttribute('aria-expanded', String(!detail.hidden));
      };
    });
    container.querySelectorAll('[data-delete]').forEach((button) => {
      button.onclick = async () => {
        if (!await confirmDialog({ title: 'Удалить замер?', message: 'Он исчезнет из истории и графика. Текущие данные профиля сохранятся.', confirmLabel: 'Удалить', danger: true })) return;
        busy(button, true, '…');
        try {
          await api(`/api/profile/metrics/${button.dataset.delete}`, { method: 'DELETE' });
          state.metricsLoaded = false;
          state.revision++;
          toast('Замер удалён.');
          if (isActive()) onChanged();
        } catch (error) { if (isActive()) { toast(error.message, true); busy(button, false); } }
      };
    });
  }
  render();
}
