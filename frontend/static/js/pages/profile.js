import { api } from '../api.js';
import { state, updateProfile } from '../state.js';
import { icon, number, date, escapeHTML, values, busy, formError, clearErrors, toast, GOALS, ACTIVITIES } from '../ui.js';
import { pageHeader, bodyFields, goalFields } from '../components.js';

export function profile({ view, signal, markDirty, logout }) {
  const user = state.user;
  view.innerHTML = `${pageHeader('Профиль', 'Точка отсчёта для твоего плана и персональных рекомендаций.')}<div class="profile-grid"><form class="card" id="profile-form"><div class="error-box form-error" role="alert" tabindex="-1" hidden></div><section class="card-section"><h2>Параметры тела</h2><p>Используются в расчёте питания. Поля можно заполнить позже или очистить.</p><div class="form-grid">${bodyFields(user, 'profile')}</div></section><section class="card-section"><h2>Цель и активность</h2><p>План подстраивается под твой образ жизни, а не наоборот.</p><div class="form-grid">${goalFields(user, 'profile')}</div></section><div class="form-actions"><button class="button primary" type="submit" disabled>${icon('check')}Сохранить изменения</button><button class="button" type="button" data-reset disabled>Сбросить</button><span class="form-status" role="status">Все изменения сохранены</span></div></form><aside><section class="card profile-summary"><span class="avatar">${escapeHTML(user.username.slice(0, 1).toUpperCase())}</span><h2>${escapeHTML(user.username)}</h2><p>${escapeHTML(user.email)}</p><span class="pill">Твоё пространство</span><div class="card-section"><div class="summary-detail"><span>В TREN с</span><strong>${date(user.created_at, { month: 'long', year: 'numeric' })}</strong></div><div class="summary-detail"><span>Вес</span><strong data-summary-weight>${number(user.weight_kg)} кг</strong></div><div class="summary-detail"><span>Цель</span><strong data-summary-goal>${escapeHTML(GOALS[user.goal])}</strong></div></div></section><section class="card" style="margin-top:20px"><h3>Данные под твоим контролем</h3><ul class="info-list"><li>${icon('shield')}Замеры и история чата доступны только твоему аккаунту.</li><li>${icon('tape')}Новый замер обновит текущий вес и рост в профиле.</li><li>${icon('leaf')}Расчёт предназначен для взрослых и носит справочный характер.</li></ul><button class="button full" data-logout style="margin-top:22px">${icon('logout')}Выйти из аккаунта</button></section></aside></div>`;
  const form = view.querySelector('form');
  const save = form.querySelector('[type="submit"]');
  const reset = form.querySelector('[data-reset]');
  const status = form.querySelector('.form-status');
  let original = JSON.stringify(values(form, ['weight_kg', 'height_cm', 'age']));
  let saving = false;
  const changed = () => {
    const dirty = JSON.stringify(values(form, ['weight_kg', 'height_cm', 'age'])) !== original;
    markDirty(dirty);
    save.disabled = saving || !dirty;
    reset.disabled = saving || !dirty;
    status.textContent = dirty ? 'Есть несохранённые изменения' : 'Все изменения сохранены';
  };
  form.addEventListener('input', changed);
  form.addEventListener('change', changed);
  reset.onclick = () => {
    const old = JSON.parse(original);
    for (const [key, value] of Object.entries(old)) form.elements.namedItem(key).value = value ?? '';
    clearErrors(form);
    changed();
  };
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (saving || !form.reportValidity()) return;
    clearErrors(form);
    saving = true;
    reset.disabled = true;
    busy(save, true);
    try {
      const result = await api('/api/profile', { method: 'PUT', body: values(form, ['weight_kg', 'height_cm', 'age']), signal });
      if (signal.aborted) return;
      updateProfile(result.user);
      original = JSON.stringify(values(form, ['weight_kg', 'height_cm', 'age']));
      view.querySelector('[data-summary-weight]').textContent = `${number(result.user.weight_kg)} кг`;
      view.querySelector('[data-summary-goal]').textContent = GOALS[result.user.goal];
      toast('Профиль сохранён. Расчёты будут обновлены.');
    } catch (error) { if (!signal.aborted) formError(form, error); }
    finally { saving = false; busy(save, false); if (!signal.aborted) changed(); }
  };
  view.querySelector('[data-logout]').onclick = logout;
  view.querySelector('[data-summary-goal]').title = ACTIVITIES[user.activity_level];
  return () => markDirty(false);
}
