const path = require('node:path');
const { randomBytes } = require('node:crypto');

function loadConfig(env = process.env) {
  const demo = env.DEMO_MODE === 'true';
  const secret = demo ? randomBytes(32).toString('hex') : env.JWT_SECRET;
  if (!secret || secret.length < 32 || /your-secret|change-me|change-in-production|generate-a-strong/i.test(secret)) {
    throw new Error('JWT_SECRET must be a non-placeholder value of at least 32 characters. See backend/.env.example.');
  }
  const port = Number(env.PORT || 5000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be an integer from 1 to 65535.');
  if (env.TRUST_PROXY && env.TRUST_PROXY !== 'loopback') throw new Error('TRUST_PROXY may only be set to loopback for a local reverse proxy.');
  const configuredKey = env.LLM_API_KEY || env.OPENAI_API_KEY;
  const apiKey = demo || !configuredKey || /^your-/i.test(configuredKey) ? null : configuredKey;
  const baseURL = env.LLM_API_BASE_URL || env.OPENAI_API_BASE_URL || undefined;
  if (baseURL && !['http:', 'https:'].includes(new URL(baseURL).protocol)) throw new Error('LLM_API_BASE_URL must be an HTTP(S) URL.');
  return {
    port, host: env.HOST || '127.0.0.1', secret, demo,
    databasePath: demo ? ':memory:' : env.DATABASE_PATH === ':memory:' ? ':memory:' : path.resolve(__dirname, '..', env.DATABASE_PATH || 'data/tren.db'),
    trustProxy: env.TRUST_PROXY === 'loopback' ? 'loopback' : false,
    apiKey, baseURL,
    model: env.LLM_API_MODEL || env.OPENAI_API_MODEL || 'gpt-4o-mini',
    rateLimits: { auth: 15, chat: 20 },
  };
}

module.exports = { loadConfig };
