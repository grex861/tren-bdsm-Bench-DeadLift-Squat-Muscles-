const bcrypt = require('bcryptjs');
const { randomBytes } = require('node:crypto');

async function seedDemo(db) {
  const passwordHash = await bcrypt.hash(randomBytes(32).toString('hex'), 10);
  await db.transaction(async (tx) => {
    const { lastID: userId } = await tx.run('INSERT INTO users (username, email, password_hash, height_cm, weight_kg, age, gender, goal, activity_level) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', ['Александр', 'demo@tren.local', passwordHash, 180, 80.4, 25, 'male', 'cut', 'moderate']);
    const today = new Date();
    today.setUTCHours(8, 0, 0, 0);
    for (let index = 0; index < 18; index++) {
      const date = new Date(today);
      date.setUTCDate(date.getUTCDate() - (17 - index) * 2);
      const weight = Math.round((82.8 - index * 0.14 + [0.1, -0.15, 0.08, 0][index % 4]) * 10) / 10;
      await tx.run('INSERT INTO user_metrics (user_id, weight_kg, height_cm, body_fat_percent, waist_cm, chest_cm, biceps_cm, notes, recorded_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [userId, weight, 180, Math.round((19.5 - index * 0.06) * 10) / 10, Math.round((87 - index * 0.16) * 10) / 10, 102, 36, 'Демонстрационные данные', date.toISOString()]);
    }
    const latest = await tx.get('SELECT weight_kg FROM user_metrics WHERE user_id = ? ORDER BY recorded_at DESC LIMIT 1', [userId]);
    await tx.run('UPDATE users SET weight_kg = ? WHERE id = ?', [latest.weight_kg, userId]);
  });
}

module.exports = { seedDemo };
