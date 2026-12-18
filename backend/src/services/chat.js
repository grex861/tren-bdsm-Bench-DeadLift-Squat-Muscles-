const { OpenAI } = require('openai');
const { HttpError } = require('../errors');
const { offlineReply } = require('./coach');

function createChatService(db, config, injectedClient) {
  const client = injectedClient !== undefined ? injectedClient : config.apiKey ? new OpenAI({ apiKey: config.apiKey, baseURL: config.baseURL, timeout: 10000, maxRetries: 0 }) : null;
  const pending = new Set();
  const history = (userId) => db.all('SELECT id, role, content, mode, created_at FROM chat_messages WHERE user_id = ? ORDER BY id ASC', [userId]);
  async function send(user, message) {
    if (pending.has(user.id)) throw new HttpError(409, 'Дождитесь ответа на предыдущее сообщение.');
    pending.add(user.id);
    try {
      const previous = await history(user.id);
      let response;
      let mode = 'offline';
      let fallback = false;
      if (client) {
        try {
          const completion = await client.chat.completions.create({
            model: config.model,
            messages: [
              { role: 'system', content: 'You are TREN, an adult fitness education assistant. Reply in the user language. Be concise and use readable paragraphs. Use only the supplied nutrition calculation for calorie and macro numbers. Never diagnose or prescribe treatment. Do not invent profile data, training records, sources, or guaranteed results.' },
              { role: 'system', content: profileContext(user) },
              ...previous.slice(-20).map(({ role, content }) => ({ role, content })),
              { role: 'user', content: message },
            ],
            max_tokens: 700,
          });
          response = completion.choices?.[0]?.message?.content?.trim();
          if (!response) throw new Error('Empty model response');
          response = response.slice(0, 12000);
          mode = 'llm';
        } catch {
          // Provider errors can contain credentials or request data; do not log their payload.
          fallback = true;
        }
      }
      response ||= offlineReply(message, user);
      await db.transaction(async (tx) => {
        await tx.run('INSERT INTO chat_messages (user_id, role, content, mode) VALUES (?, ?, ?, ?), (?, ?, ?, ?)', [user.id, 'user', message, mode, user.id, 'assistant', response, mode]);
        await tx.run('DELETE FROM chat_messages WHERE user_id = ? AND id NOT IN (SELECT id FROM chat_messages WHERE user_id = ? ORDER BY id DESC LIMIT 20)', [user.id, user.id]);
      });
      return { response, mode, ai: mode === 'llm', fallback, timestamp: new Date().toISOString() };
    } finally {
      pending.delete(user.id);
    }
  }
  async function clear(userId) {
    if (pending.has(userId)) throw new HttpError(409, 'Дождитесь ответа перед очисткой истории.');
    await db.run('DELETE FROM chat_messages WHERE user_id = ?', [userId]);
  }
  return { send, history, clear, mode: client ? 'llm' : 'offline' };
}

function profileContext(user) {
  const profile = Object.fromEntries(['weight_kg', 'height_cm', 'age', 'gender', 'goal', 'activity_level'].map((key) => [key, user[key]]));
  let nutrition = null;
  try {
    if (profile.weight_kg && profile.height_cm && profile.age && profile.gender) nutrition = require('./nutrition').calculateNutrition(profile);
  } catch { /* An incomplete or unsuitable profile must not prevent a conversation. */ }
  return JSON.stringify({ profile, nutrition });
}

module.exports = { createChatService };
