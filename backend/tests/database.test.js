const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtemp, rm } = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { openDatabase } = require('../src/database');

test('legacy database migration preserves users, metrics, and timestamps and is idempotent', async (t) => {
  const folder = await mkdtemp(path.join(os.tmpdir(), 'tren-migration-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const filename = path.join(folder, 'legacy.db');
  const legacy = new DatabaseSync(filename);
  legacy.exec(`
    CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT UNIQUE, email TEXT UNIQUE, password_hash TEXT, height_cm REAL, weight_kg REAL, created_at TEXT, updated_at TEXT);
    CREATE TABLE user_metrics (id INTEGER PRIMARY KEY, user_id INTEGER REFERENCES users(id), weight_kg REAL, height_cm REAL, body_fat_percent REAL, chest_cm REAL, waist_cm REAL, hips_cm REAL, biceps_cm REAL, thighs_cm REAL, notes TEXT, recorded_at TEXT);
    INSERT INTO users VALUES (7, 'legacy', 'legacy@example.test', 'existing-hash', 180, 80, '2026-04-04 10:00:00', '2026-04-04 10:00:00');
    INSERT INTO user_metrics (id, user_id, weight_kg, notes, recorded_at) VALUES (9, 7, 80, 'Keep this note', '2026-04-05 10:00:00');
  `);
  legacy.close();
  let db = await openDatabase(filename);
  const user = await db.get('SELECT * FROM users WHERE id = 7');
  assert.equal(user.password_hash, 'existing-hash');
  assert.equal(user.created_at, '2026-04-04 10:00:00');
  assert.equal(user.goal, 'maintenance');
  assert.equal(user.activity_level, 'moderate');
  assert.equal((await db.get('SELECT notes FROM user_metrics WHERE id = 9')).notes, 'Keep this note');
  await db.run("INSERT INTO chat_messages (user_id, role, content) VALUES (7, 'user', 'persisted')");
  await db.close();
  db = await openDatabase(filename);
  assert.equal((await db.get('SELECT COUNT(*) AS count FROM users')).count, 1);
  assert.equal((await db.get('SELECT content FROM chat_messages')).content, 'persisted');
  assert.equal((await db.get('PRAGMA foreign_keys')).foreign_keys, 1);
  await db.close();
});

test('fresh nested database path initializes and a failed transaction rolls back without affecting queued requests', async (t) => {
  const folder = await mkdtemp(path.join(os.tmpdir(), 'tren-fresh-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const db = await openDatabase(path.join(folder, 'nested', 'data', 'tren.db'));
  t.after(() => db.close());
  const failed = db.transaction(async (tx) => {
    await tx.run("INSERT INTO users (username, email, password_hash) VALUES ('rollback', 'rollback@example.test', 'test-hash')");
    await new Promise((resolve) => setTimeout(resolve, 10));
    throw new Error('test rollback');
  });
  const other = db.run("INSERT INTO users (username, email, password_hash) VALUES ('kept', 'kept@example.test', 'test-hash')");
  await assert.rejects(failed, /test rollback/);
  await other;
  assert.deepEqual((await db.all('SELECT username FROM users')).map((row) => row.username), ['kept']);
});
