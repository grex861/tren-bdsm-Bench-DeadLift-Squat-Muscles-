import { api } from './api.js';
import { state, setSession } from './state.js';
import { icon, date, toast, confirmDialog, showError } from './ui.js';
import { openMetricDialog } from './metrics.js';
import { welcome, auth } from './pages/auth.js';
import { overview } from './pages/overview.js';
import { progress } from './pages/progress.js';
import { nutrition } from './pages/nutrition.js';
import { profile } from './pages/profile.js';
import { coach } from './pages/coach.js';

const view = document.getElementById('view');
const titles = { welcome: 'Твой ритм, твой прогресс', login: 'Вход', register: 'Регистрация', dashboard: 'Обзор', progress: 'Прогресс', nutrition: 'Питание', coach: 'Тренер', profile: 'Профиль' };
const pages = { welcome, login: auth, register: auth, dashboard: overview, progress, nutrition, profile, coach };
const protectedRoutes = new Set(['dashboard', 'progress', 'nutrition', 'coach', 'profile']);
let currentRoute = null;
let controller = new AbortController();
let cleanup;
let dirty = false;
let guarding = false;
let renderVersion = 0;

function routeFromHash() {
  const route = location.hash.replace(/^#\/?/, '').split('?')[0];
  return Object.hasOwn(pages, route) ? route : state.token ? 'dashboard' : 'welcome';
}
function markDirty(value) {
  dirty = value;
  const button = document.getElementById('header-add');
  button.disabled = value;
  button.title = value ? 'Сначала сохраните или сбросьте изменения формы' : 'Добавить новый замер';
}
function shell() {
  const signedIn = Boolean(state.user && state.token);
  document.body.dataset.mode = signedIn ? 'app' : 'guest';
  for (const id of ['sidebar', 'topbar', 'app-footer']) document.getElementById(id).hidden = !signedIn;
  document.getElementById('demo-tag').hidden = !signedIn || !state.config?.demo;
  document.getElementById('demo-banner').hidden = !signedIn || !state.config?.demo;
  if (signedIn) {
    document.getElementById('account-name').textContent = state.user.username;
    document.getElementById('account-avatar').textContent = state.user.username.slice(0, 1).toUpperCase();
  }
  document.getElementById('header-date').textContent = date(new Date(), { weekday: 'short', month: 'long', year: 'numeric' });
}
async function mayLeave() {
  if (!dirty) return true;
  if (guarding) return false;
  guarding = true;
  const accepted = await confirmDialog({ title: 'Уйти без сохранения?', message: 'Несохранённые данные формы будут потеряны.', confirmLabel: 'Уйти без сохранения' });
  guarding = false;
  return accepted;
}
function navigate(route, force = false) {
  if (force) {
    markDirty(false);
    history.replaceState(null, '', `#/${route}`);
    return render(true);
  }
  if (location.hash === `#/${route}`) return render(true);
  location.hash = `/${route}`;
}
async function logout() {
  if (!await mayLeave()) return;
  setSession(null, null);
  navigate('welcome', true);
  toast('Ты вышел из аккаунта.');
}
async function render(force = false) {
  let route = routeFromHash();
  if (protectedRoutes.has(route) && !state.token) route = 'login';
  if (!protectedRoutes.has(route) && state.token && state.user) route = 'dashboard';
  if (route === currentRoute && !force) return;
  if (!force && currentRoute && !await mayLeave()) {
    history.replaceState(null, '', `#/${currentRoute}`);
    return;
  }
  const version = ++renderVersion;
  controller.abort();
  cleanup?.();
  cleanup = null;
  document.querySelectorAll('dialog').forEach((dialog) => dialog.close());
  markDirty(false);
  controller = new AbortController();
  const signal = controller.signal;
  currentRoute = route;
  history.replaceState(null, '', `#/${route}`);
  shell();
  document.title = `${titles[route]} · TREN`;
  document.getElementById('breadcrumb-page').textContent = titles[route];
  document.querySelectorAll('[data-route]').forEach((link) => {
    const active = link.dataset.route === route;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  window.scrollTo({ top: 0, behavior: 'instant' });
  try {
    const disposal = await pages[route]({ view, signal, route, navigate, refresh: () => render(true), markDirty, logout });
    if (version !== renderVersion) { disposal?.(); return; }
    cleanup = disposal;
  } catch (error) { if (!signal.aborted) showError(view, error, () => render(true)); }
}

async function boot() {
  try {
    state.config = await api('/api/config', { auth: false });
    if (state.token) {
      try { state.user = (await api('/api/profile')).user; }
      catch (error) { if (error.status !== 401) throw error; }
    }
    await render(true);
  } catch (error) { showError(view, error, boot); }
}

document.querySelectorAll('[data-icon]').forEach((element) => { element.innerHTML = icon(element.dataset.icon); });
window.addEventListener('hashchange', () => render());
window.addEventListener('profile-updated', shell);
window.addEventListener('session-changed', shell);
window.addEventListener('session-expired', () => { navigate('login', true); toast('Сессия истекла. Войди снова, чтобы продолжить.', true); });
window.addEventListener('beforeunload', (event) => { if (dirty) { event.preventDefault(); event.returnValue = ''; } });
document.getElementById('skip-link').onclick = (event) => { event.preventDefault(); view.focus(); };
document.getElementById('logout').onclick = logout;
document.getElementById('header-add').onclick = () => openMetricDialog({ onDirty: markDirty, onSaved: () => render(true) });
boot();
