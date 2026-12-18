let storedToken = null;
try { storedToken = localStorage.getItem('tren_token'); } catch { /* Storage can be unavailable in private browsing. */ }

export const state = { token: storedToken, user: null, config: null };
let version = 0;
let sessionController = new AbortController();

function resetWorkspace() {
  Object.assign(state, { revision: 0, metrics: [], metricsTotal: 0, metricsLoaded: false, metricsHasMore: false, plan: null, planLoaded: false, planError: null, chatMessages: null, chatPending: false, chatMode: null, chatDraft: '', trendPeriod: 30, trendMetric: 'weight_kg' });
}
resetWorkspace();

export function setSession(user, token) {
  sessionController.abort();
  sessionController = new AbortController();
  version++;
  resetWorkspace();
  state.user = user;
  state.token = token;
  try {
    if (token) localStorage.setItem('tren_token', token);
    else localStorage.removeItem('tren_token');
    localStorage.removeItem('tren_user');
  } catch { /* The current session still works without persistent storage. */ }
  window.dispatchEvent(new CustomEvent('session-changed'));
}

export const sessionVersion = () => version;
export const sessionSignal = () => sessionController.signal;
export const completeProfile = (user = state.user) => Boolean(user?.weight_kg && user?.height_cm && user?.age && user?.gender);
export const profilePayload = (user = state.user) => Object.fromEntries(['weight_kg', 'height_cm', 'age', 'gender', 'goal', 'activity_level'].map((key) => [key, user?.[key] ?? null]));
export function updateProfile(user, metricsChanged = false) {
  state.user = user;
  state.revision++;
  state.planLoaded = false;
  state.plan = null;
  state.planError = null;
  if (metricsChanged) state.metricsLoaded = false;
  window.dispatchEvent(new CustomEvent('profile-updated'));
}
