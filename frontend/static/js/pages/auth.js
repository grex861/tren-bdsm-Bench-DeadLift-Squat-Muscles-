import { api } from '../api.js';
import { state, setSession } from '../state.js';
import { icon, field, values, busy, formError, clearErrors, toast } from '../ui.js';

const brand = '<a class="brand" href="#/welcome"><span class="brand-mark">t.</span><span>TREN<span class="brand-subtitle">ТВОЙ РИТМ. ТВОЙ ПРОГРЕСС.</span></span></a>';
const footer = '<footer class="guest-footer"><span>TREN · Bench. Deadlift. Squat. Muscles.</span><span>Твой план. В твоём темпе.</span></footer>';
const guestNav = () => `<nav class="guest-nav" aria-label="Навигация для гостей">${brand}<div class="guest-nav-actions"><a class="button" href="#/login">Войти</a><a class="button dark guest-register" href="#/register">Начать сейчас ${icon('arrow')}</a></div></nav>`;

function bindDemo(view, navigate) {
  view.querySelectorAll('[data-demo]').forEach((button) => {
    button.onclick = async () => {
      busy(button, true, 'Открываем демо…');
      try {
        const result = await api('/api/auth/demo', { method: 'POST', body: {}, auth: false });
        setSession(result.user, result.token);
        navigate('dashboard');
      } catch (error) { toast(error.message, true); busy(button, false); }
    };
  });
}

export function welcome({ view, navigate }) {
  view.innerHTML = `${guestNav()}<section class="landing-hero"><div class="landing-copy"><div class="eyebrow">TRAIN. TRACK. REPEAT.</div><h1>Твой ритм.<br>Твой <span>прогресс.</span></h1><p>Питание, параметры тела и ответы на вопросы о тренировках — в одном спокойном пространстве. Сфокусируйся на себе, а изменения оставь цифрам.</p><div class="landing-actions"><a class="button dark" href="#/register">Создать аккаунт ${icon('arrow')}</a>${state.config.demo ? `<button class="button primary" data-demo>Посмотреть демо ${icon('spark')}</button>` : ''}</div><div class="landing-footnote">Твои данные · понятные ориентиры · маленькие шаги каждый день</div></div><div class="landing-art" aria-hidden="true"><div class="art-top"><span>MAKE IT PERSONAL</span><span>EST. 2026</span></div><div class="art-monogram">t.</div><div class="art-bottom"><strong>Сильнее, шаг за шагом.</strong><span>Замечай изменения. Держи фокус. Продолжай.</span></div></div></section><div class="feature-grid">${[['chart','Видеть изменения','Сохраняй замеры и сравнивай показатели на графике. Смотри на тенденцию, а не на случайную цифру.'],['leaf','Понимать питание','Получай ориентиры по калориям, белкам, жирам и углеводам на основе своих параметров и цели.'],['chat','Разбираться в тренировках','Задавай вопросы помощнику. Справочный режим доступен без подключения внешнего AI-сервиса.']].map(([symbol,title,text]) => `<article class="card feature-card"><span class="stat-icon">${icon(symbol)}</span><h2>${title}</h2><p>${text}</p></article>`).join('')}</div>${footer}`;
  bindDemo(view, navigate);
}

export function auth({ view, navigate, route, signal }) {
  const register = route === 'register';
  view.innerHTML = `${guestNav()}<div class="auth-layout"><aside class="auth-story"><div class="eyebrow">ТВОЁ ЛИЧНОЕ ПРОСТРАНСТВО</div><h2>Большие изменения<br>начинаются<br>с малого.</h2><p>Один замер. Один понятный план.<br>Ещё один шаг к себе.</p><div class="art-monogram" aria-hidden="true">t.</div></aside><section class="auth-form-panel"><h1>${register ? 'Начнём с тебя.' : 'С возвращением.'}</h1><p>${register ? 'Создай аккаунт — и собери свой план шаг за шагом.' : 'Войди, чтобы продолжить свой путь.'}</p><form id="auth-form"><div class="error-box form-error" role="alert" tabindex="-1" hidden></div><div class="form-grid">${register ? field({ name: 'username', prefix: 'auth', type: 'text', label: 'Как к тебе обращаться', required: true, autocomplete: 'nickname', placeholder: 'Твоё имя' }) : ''}${field({ name: 'email', prefix: 'auth', type: 'email', label: 'Email', required: true, autocomplete: 'email', placeholder: 'you@example.com' })}${field({ name: 'password', prefix: 'auth', type: 'password', label: 'Пароль', required: true, autocomplete: register ? 'new-password' : 'current-password', hint: register ? 'От 8 символов · не более 72 байт' : '' })}</div><button type="submit" class="button dark full" style="margin-top:24px">${register ? 'Создать аккаунт' : 'Войти в аккаунт'} ${icon('arrow')}</button></form><div class="auth-switch">${register ? 'Уже есть аккаунт? <a href="#/login">Войти</a>' : 'Впервые здесь? <a href="#/register">Создать аккаунт</a>'}</div>${state.config.demo ? '<button class="button full auth-demo" data-demo>Открыть демо без регистрации</button>' : ''}</section></div>${footer}`;
  const form = view.querySelector('form');
  const button = form.querySelector('[type="submit"]');
  form.elements.password.minLength = register ? 8 : 1;
  if (register) { form.elements.username.minLength = 3; form.elements.username.maxLength = 40; }
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (!form.reportValidity() || button.disabled) return;
    clearErrors(form);
    busy(button, true, register ? 'Создаём аккаунт…' : 'Входим…');
    try {
      const result = await api(`/api/auth/${register ? 'register' : 'login'}`, { method: 'POST', body: values(form), auth: false, signal });
      if (signal.aborted) return;
      setSession(result.user, result.token);
      navigate(register ? 'profile' : 'dashboard');
      if (register) toast('Аккаунт готов. Заполни профиль, чтобы получить персональный расчёт.');
    } catch (error) { if (!signal.aborted) { formError(form, error); busy(button, false); } }
  };
  bindDemo(view, navigate);
}
