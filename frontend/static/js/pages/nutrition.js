import { api } from '../api.js';
import { state, updateProfile } from '../state.js';
import { loadPlan } from '../data.js';
import { icon, number, escapeHTML, values, busy, formError, clearErrors, toast, GOALS } from '../ui.js';
import { pageHeader, bodyFields, goalFields, macroMarkup } from '../components.js';

export async function nutrition({ view, signal }) {
  const user = state.user;
  view.innerHTML = `${pageHeader('Питание', 'Понятный ориентир по калориям и макронутриентам под твою цель.')}<div class="nutrition-grid"><form class="card" id="nutrition-form"><div class="card-header"><div><h2>Твой расчёт</h2><p>Данные подставлены из профиля. Можно проверить другой сценарий.</p></div><span class="stat-icon">${icon('leaf')}</span></div><div class="error-box form-error" role="alert" tabindex="-1" hidden></div><div class="form-grid">${bodyFields(user, 'nutrition', true)}${goalFields(user, 'nutrition')}</div><div class="form-actions"><button class="button primary" type="submit">${icon('fire')}Рассчитать</button><button class="button" type="button" data-apply>Применить к профилю</button></div><p class="field-hint" style="margin-top:12px">«Рассчитать» показывает предпросмотр. «Применить» сохраняет параметры и цель в профиле.</p><details class="formula-details"><summary>Как устроен расчёт</summary><p>Основной обмен оценивается по формуле Миффлина — Сан Жеора: 10 × вес + 6,25 × рост − 5 × возраст + коэффициент (+5 / −161). Затем применяется коэффициент активности. Для снижения веса вычитается 500 ккал, для набора добавляется 500 ккал.</p><p>Белки: 1,8 / 2,2 / 2 г на кг для поддержания / снижения / набора. Жиры: 1 / 0,8 / 1 г на кг. Углеводы заполняют оставшуюся калорийность. Это настройки учебного приложения, а не индивидуальное назначение.</p></details></form><aside id="nutrition-result" class="card nutrition-result" aria-live="polite"></aside></div><div class="notice info" style="margin-top:24px">Расчёт — отправная точка для взрослых. Он не учитывает заболевания, беременность и индивидуальные особенности. Для персонального рациона обратитесь к специалисту.</div>`;
  const form = view.querySelector('form');
  const button = form.querySelector('[type="submit"]');
  const apply = form.querySelector('[data-apply]');
  const output = view.querySelector('#nutrition-result');
  let saving = false;
  let calculated = false;
  function result(plan, preview = false) {
    if (!plan) {
      output.innerHTML = `<span class="stat-icon">${icon('fire')}</span><h2 style="margin-top:19px">Твой дневной ориентир</h2><p class="muted small-text" style="margin-top:12px">Заполни параметры и нажми «Рассчитать». Здесь появятся калории и макронутриенты.</p>`;
      return;
    }
    output.innerHTML = `<span class="pill ${preview ? 'orange' : ''}">${preview ? 'Предпросмотр' : 'По данным профиля'}</span><div class="eyebrow" style="margin-top:22px">ДНЕВНАЯ ЦЕЛЬ</div><div class="calorie-number" data-target-calories>${number(plan.target_calories, 0)} <small>ккал</small></div><p class="muted small-text">${escapeHTML(GOALS[plan.goal])}</p>${macroMarkup(plan)}<div class="calculation-steps"><div><span>Основной обмен</span><strong>${number(plan.bmr, 0)} ккал</strong></div><div><span>С учётом активности</span><strong>${number(plan.tdee, 0)} ккал</strong></div><div><span>Поправка цели</span><strong>${plan.adjustment > 0 ? '+' : ''}${number(plan.adjustment, 0)} ккал</strong></div></div><p class="field-hint" style="margin-top:15px">Макронутриенты округлены до грамма; расхождение с целью не превышает 2 ккал.</p>`;
  }
  result(null);
  async function calculate(persist) {
    if (saving || !form.reportValidity()) return;
    saving = true;
    calculated = true;
    clearErrors(form);
    busy(persist ? apply : button, true, persist ? 'Сохраняем…' : 'Считаем…');
    (persist ? button : apply).disabled = true;
    try {
      const payload = values(form, ['weight_kg', 'height_cm', 'age']);
      const plan = await api('/api/nutrition/calculate', { method: 'POST', body: payload, signal });
      if (persist) {
        const saved = await api('/api/profile', { method: 'PUT', body: payload, signal });
        if (signal.aborted) return;
        updateProfile(saved.user);
        state.plan = plan;
        state.planLoaded = true;
        toast('Параметры и цель сохранены в профиле.');
      }
      if (!signal.aborted) result(plan, !persist);
    } catch (error) { if (!signal.aborted) formError(form, error); }
    finally { saving = false; busy(button, false); busy(apply, false); }
  }
  form.onsubmit = (event) => { event.preventDefault(); calculate(false); };
  apply.onclick = () => calculate(true);
  try { const plan = await loadPlan(); if (!signal.aborted && !calculated) result(plan); }
  catch (error) { if (!signal.aborted && !calculated) formError(form, error); }
}
