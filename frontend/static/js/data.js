import { api } from './api.js';
import { state, sessionVersion, completeProfile, profilePayload } from './state.js';

const requests = new Map();
window.addEventListener('session-changed', () => requests.clear());

function cached(key, operation) {
  if (requests.has(key)) return requests.get(key);
  const version = sessionVersion();
  const promise = operation().then((result) => {
    if (version !== sessionVersion()) throw new DOMException('Session changed', 'AbortError');
    return result;
  }).finally(() => { if (requests.get(key) === promise) requests.delete(key); });
  requests.set(key, promise);
  return promise;
}

export async function loadMetrics(force = false) {
  if (state.metricsLoaded && !force) return state.metrics;
  const revision = state.revision;
  return cached(`metrics:${revision}`, async () => {
    const version = sessionVersion();
    const result = await api('/api/profile/metrics?limit=100');
    if (version !== sessionVersion() || revision !== state.revision) return [];
    state.metrics = result.metrics;
    state.metricsTotal = result.total;
    state.metricsHasMore = result.has_more;
    state.metricsLoaded = true;
    return state.metrics;
  });
}

export async function loadMoreMetrics() {
  const revision = state.revision;
  return cached(`more-metrics:${revision}`, async () => {
    const version = sessionVersion();
    const result = await api(`/api/profile/metrics?limit=100&offset=${state.metrics.length}`);
    if (version !== sessionVersion() || revision !== state.revision) return [];
    state.metrics.push(...result.metrics);
    state.metricsTotal = result.total;
    state.metricsHasMore = result.has_more;
    return state.metrics;
  });
}

export async function loadPlan(force = false) {
  if (state.planLoaded && !force) return state.plan;
  if (!completeProfile()) { state.plan = null; state.planLoaded = true; return null; }
  const revision = state.revision;
  return cached(`plan:${revision}`, async () => {
    const version = sessionVersion();
    try {
      const plan = await api('/api/nutrition/calculate', { method: 'POST', body: profilePayload() });
      if (version !== sessionVersion() || revision !== state.revision) return null;
      state.plan = plan;
      state.planError = null;
    } catch (error) {
      if (![400, 422].includes(error.status)) throw error;
      if (version !== sessionVersion() || revision !== state.revision) return null;
      state.plan = null;
      state.planError = error.message;
    }
    state.planLoaded = true;
    return state.plan;
  });
}

export async function loadHistory(force = false) {
  if (state.chatMessages && !force) return state.chatMessages;
  return cached('history', async () => {
    const version = sessionVersion();
    const result = await api('/api/chat/history');
    if (version !== sessionVersion()) return [];
    state.chatMessages = result.messages;
    state.chatMode = result.mode;
    return state.chatMessages;
  });
}
