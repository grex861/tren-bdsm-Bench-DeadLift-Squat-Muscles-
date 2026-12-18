import { api } from '../api.js';
import { state, sessionVersion, completeProfile } from '../state.js';
import { loadHistory } from '../data.js';
import { icon, escapeHTML, messageHTML, loading, showError, toast, busy, confirmDialog, number, GOALS } from '../ui.js';
import { pageHeader } from '../components.js';

export async function coach({ view, signal, refresh }) {
  view.innerHTML = loading();
  try {
    await loadHistory();
    if (signal.aborted) return;
    view.innerHTML = `${pageHeader('Твой тренер', 'Разберёмся в питании, тренировках и твоём прогрессе.')}<div class="coach-layout"><section class="card chat-card"><div class="chat-heading"><div class="coach-identity"><span class="coach-avatar">${icon('spark')}</span><div><strong>TREN Coach</strong><small><span class="status-dot"></span><span data-mode-label></span></small></div></div><button class="icon-button" data-clear aria-label="Очистить историю чата">${icon('trash')}</button></div><div class="chat-messages" id="chat-messages" role="log" aria-label="Сообщения чата" aria-live="polite" aria-relevant="additions text"></div><form class="chat-composer" id="chat-form"><div class="error-box form-error" role="alert" tabindex="-1" hidden></div><div class="composer-row"><label class="sr-only" for="chat-input">Сообщение тренеру</label><textarea id="chat-input" name="message" placeholder="Что хочешь узнать?" maxlength="2000" rows="1" required></textarea><button class="button primary" type="submit" aria-label="Отправить сообщение">${icon('arrow')}</button></div><div class="composer-hint"><span>Enter — отправить · Shift + Enter — новая строка</span><span data-counter>0 / 2000</span></div></form></section><aside class="coach-sidebar"><section class="card"><span class="pill ${state.config.assistant_mode === 'llm' ? '' : 'orange'}">${state.config.assistant_mode === 'llm' ? 'AI подключён' : 'Справочный режим'}</span><h3 style="margin-top:16px">${state.config.assistant_mode === 'llm' ? 'Ответы с учётом контекста' : 'Понятно и без интернета'}</h3><p>${state.config.assistant_mode === 'llm' ? 'Для ответа внешнему AI-сервису передаются сообщения и параметры профиля. При недоступности сервиса включаются локальные справочные ответы.' : 'Ответы основаны на локальном справочнике. Помощник объясняет общие принципы и использует тот же расчёт питания, что и калькулятор.'}</p><span class="field-hint">Сохраняются последние 10 пар сообщений. История доступна только твоему аккаунту.</span></section><section class="card"><h3>Контекст твоего плана</h3>${completeProfile() ? `<div class="summary-detail"><span>Вес</span><strong>${number(state.user.weight_kg)} кг</strong></div><div class="summary-detail"><span>Цель</span><strong>${escapeHTML(GOALS[state.user.goal])}</strong></div><p>Рекомендации по питанию опираются на текущий профиль.</p>` : '<p>Заполни вес, рост, возраст и пол для формулы, чтобы получить персональный расчёт.</p>'}<a class="text-link" href="#/profile">Открыть профиль ${icon('arrow')}</a></section></aside></div>`;
    const messages = view.querySelector('#chat-messages');
    const form = view.querySelector('form');
    const input = form.elements.message;
    const sendButton = form.querySelector('[type="submit"]');
    const clearButton = view.querySelector('[data-clear]');
    const counter = form.querySelector('[data-counter]');
    const prompts = ['Сколько калорий мне нужно?', 'Как отслеживать прогресс?', 'С чего начать тренировки?', 'Как восстановиться?'];
    function draw(forceScroll = false) {
      const nearBottom = messages.scrollHeight - messages.clientHeight - messages.scrollTop < 80;
      const oldTop = messages.scrollTop;
      const rows = state.chatMessages || [];
      view.querySelector('[data-mode-label]').textContent = state.chatMode === 'llm' ? 'AI-помощник' : 'Справочный режим';
      messages.innerHTML = rows.length ? rows.map((row) => `<article class="message ${row.role === 'user' ? 'user' : 'assistant'}"><div class="message-label">${row.role === 'user' ? escapeHTML(state.user.username) : `TREN · ${row.mode === 'llm' ? 'AI' : 'справочник'}`}</div><div class="message-body">${messageHTML(row.content)}</div></article>`).join('') : `<div class="chat-empty"><div class="coach-avatar">${icon('spark')}</div><h2>С чего начнём?</h2><p>Спроси о питании, тренировках или изменениях в твоих показателях. Можно начать с одного из вопросов.</p><div class="prompt-grid">${prompts.map((prompt, index) => `<button type="button" class="prompt-button" data-prompt="${index}">${prompt} ${icon('arrow')}</button>`).join('')}</div></div>`;
      if (state.chatPending) messages.insertAdjacentHTML('beforeend', '<article class="message assistant"><div class="message-label">TREN</div><div class="message-body" role="status">Готовим ответ…</div></article>');
      input.disabled = state.chatPending;
      sendButton.disabled = state.chatPending || !input.value.trim();
      clearButton.disabled = state.chatPending || !rows.length;
      if (forceScroll || nearBottom) messages.scrollTop = messages.scrollHeight;
      else messages.scrollTop = oldTop;
      messages.querySelectorAll('[data-prompt]').forEach((button) => { button.onclick = () => { input.value = prompts[Number(button.dataset.prompt)]; counter.textContent = `${input.value.length} / 2000`; send(); }; });
    }
    async function send() {
      const text = input.value.trim();
      if (!text || text.length > 2000 || state.chatPending) return;
      const version = sessionVersion();
      const previous = [...(state.chatMessages || [])];
      state.chatMessages = [...previous, { role: 'user', content: text }];
      state.chatPending = true;
      state.chatDraft = '';
      input.value = '';
      counter.textContent = '0 / 2000';
      form.querySelector('.form-error').hidden = true;
      draw(true);
      try {
        const response = await api('/api/chat', { method: 'POST', body: { message: text } });
        if (version !== sessionVersion()) return;
        state.chatMessages = [...previous, { role: 'user', content: text, mode: response.mode }, { role: 'assistant', content: response.response, mode: response.mode }].slice(-20);
        state.chatMode = response.mode;
        if (response.fallback) toast('AI-сервис временно недоступен. Ответ подготовлен в справочном режиме.');
      } catch (error) {
        if (version !== sessionVersion()) return;
        state.chatMessages = previous;
        state.chatDraft = text;
        if (error.name !== 'AbortError') toast(error.message, true);
      } finally {
        if (version === sessionVersion()) {
          state.chatPending = false;
          window.dispatchEvent(new CustomEvent('chat-updated'));
        }
      }
    }
    input.value = state.chatDraft || '';
    counter.textContent = `${input.value.length} / 2000`;
    input.addEventListener('input', () => { state.chatDraft = input.value; counter.textContent = `${input.value.length} / 2000`; sendButton.disabled = !input.value.trim() || state.chatPending; });
    input.addEventListener('keydown', (event) => { if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); send(); } });
    form.onsubmit = (event) => { event.preventDefault(); send(); };
    clearButton.onclick = async () => {
      if (!await confirmDialog({ title: 'Очистить историю чата?', message: 'Последние сообщения будут удалены из твоего аккаунта.', confirmLabel: 'Очистить', danger: true })) return;
      busy(clearButton, true, '…');
      try {
        await api('/api/chat/history', { method: 'DELETE', signal });
        if (signal.aborted) return;
        state.chatMessages = [];
        draw();
        toast('История чата очищена.');
      } catch (error) { if (!signal.aborted) { toast(error.message, true); busy(clearButton, false); } }
    };
    window.addEventListener('chat-updated', () => { input.value = state.chatDraft || ''; counter.textContent = `${input.value.length} / 2000`; draw(); }, { signal });
    draw(true);
  } catch (error) { if (!signal.aborted) showError(view, error, refresh); }
}
