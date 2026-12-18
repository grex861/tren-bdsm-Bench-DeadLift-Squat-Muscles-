const paths = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  chart: '<path d="M4 3v17h17M8 14l4-5 4 3 5-7"/>',
  leaf: '<path d="M20 4C8 2 3 7 5 14c2 6 11 7 14-1 1-3 1-6 1-9ZM4 21l11-12"/>',
  chat: '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.5 9.5 9.5 0 0 1-4-1l-5 2 1.5-5A8 8 0 0 1 3 11.5 8.5 8.5 0 0 1 12 3a8.5 8.5 0 0 1 9 8.5Z"/><path d="M8 11h.01M12 11h.01M16 11h.01"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a7 7 0 0 1 7-6h2a7 7 0 0 1 7 6v2"/>',
  logout: '<path d="M9 4H4v16h5M13 8l4 4-4 4M8 12h13"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrow: '<path d="M5 12h14M14 7l5 5-5 5"/>',
  down: '<path d="m7 10 5 5 5-5"/>',
  weight: '<path d="M5 8h14l2 12H3L5 8Z"/><path d="M8 8V6a4 4 0 0 1 8 0v2"/><path d="m12 13 2-2"/>',
  tape: '<rect x="3" y="6" width="18" height="12" rx="3"/><path d="M7 6v5M11 6v3M15 6v5M19 6v3"/>',
  fire: '<path d="M12 3c2 5 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-7 0 3 1 4 2 4 2-2 2-5 1-8Z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4M17 3v4M3 11h18M8 15h.01M12 15h.01M16 15h.01"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/>',
  refresh: '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M6 7a7 7 0 0 1 12-1l2 3M4 15l2 3a7 7 0 0 0 12-1"/>',
  spark: '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z"/>',
  shield: '<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z"/><path d="m8 12 3 3 5-6"/>',
};
export const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${paths[name] || paths.spark}</svg>`;
export const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
export const number = (value, digits = 1) => value === null || value === undefined || !Number.isFinite(Number(value)) ? '—' : new Intl.NumberFormat('ru-RU', { maximumFractionDigits: digits }).format(Number(value));
export function date(value, options = {}) {
  const normalized = typeof value === 'string' && !value.includes('T') ? value.replace(' ', 'T') + 'Z' : value;
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? '—' : new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', ...options }).format(parsed);
}
export const GOALS = { maintenance: 'Поддержание', cut: 'Снижение веса', bulk: 'Набор массы' };
export const ACTIVITIES = { sedentary: 'Низкая · мало движения', light: 'Лёгкая · 1–3 занятия в неделю', moderate: 'Средняя · 3–5 занятий в неделю', active: 'Высокая · 6–7 занятий в неделю', very_active: 'Очень высокая · тяжёлая физическая работа' };
export const METRICS = { weight_kg: ['Вес', 'кг'], waist_cm: ['Талия', 'см'], body_fat_percent: ['Доля жира', '%'], chest_cm: ['Грудь', 'см'], hips_cm: ['Бёдра', 'см'], biceps_cm: ['Бицепс', 'см'], thighs_cm: ['Бедро', 'см'] };

export function field({ name, label, prefix = 'field', type = 'number', value, min, max, step = '0.1', required = false, hint = '', options, autocomplete, placeholder = '' }) {
  const id = `${prefix}-${name}`;
  const attributes = `id="${id}" name="${name}" aria-describedby="${id}-error${hint ? ' ' + id + '-hint' : ''}" ${required ? 'required' : ''}`;
  let input;
  if (options) input = `<select ${attributes}>${!required || !Object.hasOwn(options, value) ? `<option value="" ${required ? 'disabled selected' : ''}>${required ? 'Выберите' : 'Не указано'}</option>` : ''}${Object.entries(options).map(([key, text]) => `<option value="${escapeHTML(key)}" ${value === key ? 'selected' : ''}>${escapeHTML(text)}</option>`).join('')}</select>`;
  else if (type === 'textarea') input = `<textarea ${attributes} maxlength="500" rows="3" placeholder="${escapeHTML(placeholder)}">${escapeHTML(value)}</textarea>`;
  else input = `<input ${attributes} type="${type}" value="${escapeHTML(value)}" ${min !== undefined ? `min="${min}"` : ''} ${max !== undefined ? `max="${max}"` : ''} ${type === 'number' ? `step="${step}" inputmode="${step === '1' ? 'numeric' : 'decimal'}"` : ''} ${autocomplete ? `autocomplete="${autocomplete}"` : ''} placeholder="${escapeHTML(placeholder)}">`;
  return `<div class="field">${`<label for="${id}">${escapeHTML(label)}${required ? ' <span aria-hidden="true">*</span>' : ''}</label>`}${input}<span id="${id}-error" class="field-error" data-error-for="${name}"></span>${hint ? `<span class="field-hint" id="${id}-hint">${escapeHTML(hint)}</span>` : ''}</div>`;
}

export function values(form, numericFields = []) {
  return Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, numericFields.includes(key) ? value === '' ? null : Number(value) : key === 'gender' && value === '' ? null : value]));
}

export function clearErrors(form) {
  form.querySelectorAll('[data-error-for]').forEach((element) => { element.textContent = ''; });
  form.querySelectorAll('[aria-invalid]').forEach((element) => element.removeAttribute('aria-invalid'));
  const message = form.querySelector('.form-error');
  if (message) { message.textContent = ''; message.hidden = true; }
}

export function formError(form, error) {
  if (error.name === 'AbortError') return;
  clearErrors(form);
  for (const [name, text] of Object.entries(error.fields || {})) {
    const element = form.elements.namedItem(name);
    if (element?.setAttribute) element.setAttribute('aria-invalid', 'true');
    const target = form.querySelector(`[data-error-for="${CSS.escape(name)}"]`);
    if (target) target.textContent = text;
  }
  const message = form.querySelector('.form-error');
  if (message) { message.textContent = error.message; message.hidden = false; }
  (form.querySelector('[aria-invalid="true"]') || message)?.focus();
}

export function busy(button, pending, label = 'Сохраняем…') {
  if (pending) { button.dataset.originalHtml ||= button.innerHTML; button.textContent = label; button.disabled = true; }
  else { if (button.dataset.originalHtml) button.innerHTML = button.dataset.originalHtml; button.disabled = false; }
}

let toastTimer;
export function toast(message, error = false) {
  const target = document.getElementById('toast');
  clearTimeout(toastTimer);
  target.textContent = message;
  target.classList.toggle('error', error);
  target.hidden = false;
  toastTimer = setTimeout(() => { target.hidden = true; }, 5000);
}

export function confirmDialog({ title, message, confirmLabel = 'Продолжить', danger = false }) {
  return new Promise((resolve) => {
    const dialog = document.createElement('dialog');
    dialog.className = 'confirm-dialog';
    dialog.setAttribute('aria-labelledby', 'confirm-title');
    dialog.innerHTML = `<h2 id="confirm-title">${escapeHTML(title)}</h2><p>${escapeHTML(message)}</p><div class="form-actions"><button class="button" data-cancel>Отмена</button><button class="button ${danger ? 'danger' : 'primary'}" data-confirm>${escapeHTML(confirmLabel)}</button></div>`;
    dialog.querySelector('[data-cancel]').onclick = () => dialog.close('cancel');
    dialog.querySelector('[data-confirm]').onclick = () => dialog.close('confirm');
    dialog.addEventListener('close', () => { const accepted = dialog.returnValue === 'confirm'; dialog.remove(); resolve(accepted); }, { once: true });
    document.body.appendChild(dialog);
    dialog.showModal();
    dialog.querySelector('[data-cancel]').focus();
  });
}

export const loading = () => '<div class="loading-grid" aria-label="Загрузка" aria-busy="true"><div class="skeleton"></div><div class="skeleton"></div></div>';
export function empty(title, message, iconName = 'chart', action = '') {
  return `<div class="empty-state"><span class="empty-icon">${icon(iconName)}</span><h3>${escapeHTML(title)}</h3><p>${escapeHTML(message)}</p>${action}</div>`;
}
export function showError(container, error, retry) {
  if (error.name === 'AbortError') return;
  container.innerHTML = `<div class="card error-state"><h2>Не удалось загрузить данные</h2><p>${escapeHTML(error.message)}</p><button class="button" data-retry>${icon('refresh')}Повторить</button></div>`;
  container.querySelector('[data-retry]').onclick = retry;
}
export function messageHTML(text) {
  return escapeHTML(text).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\\n/g, '\n');
}
