const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs/promises');
const path = require('node:path');

async function openDatabase(filename) {
  if (filename !== ':memory:') await fs.mkdir(path.dirname(filename), { recursive: true });
  const connection = new DatabaseSync(filename);
  const raw = {
    async run(sql, params = []) {
      const result = connection.prepare(sql).run(...params);
      return { lastID: Number(result.lastInsertRowid), changes: Number(result.changes) };
    },
    async get(sql, params = []) { return connection.prepare(sql).get(...params); },
    async all(sql, params = []) { return connection.prepare(sql).all(...params); },
    async exec(sql) { connection.exec(sql); },
  };
  // Queue whole transactions so another HTTP request cannot enter an open transaction.
  let queue = Promise.resolve();
  const enqueue = (operation) => {
    const result = queue.then(operation);
    queue = result.catch(() => {});
    return result;
  };
  const db = Object.fromEntries(Object.keys(raw).map((method) => [method, (...args) => enqueue(() => raw[method](...args))]));
  db.transaction = (operation) => enqueue(async () => {
    await raw.exec('BEGIN IMMEDIATE');
    try {
      const result = await operation(raw);
      await raw.exec('COMMIT');
      return result;
    } catch (error) {
      await raw.exec('ROLLBACK');
      throw error;
    }
  });
  db.close = () => enqueue(async () => connection.close());
  try {
    await db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;');
    await migrate(db);
    return db;
  } catch (error) {
    await db.close();
    throw error;
  }
}

async function migrate(db) {
  const { user_version: version } = await db.get('PRAGMA user_version');
  if (version > 1) throw new Error('Unsupported database schema version');
  if (version === 1) return;
  await db.transaction(async (tx) => {
    await tx.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        height_cm REAL, weight_kg REAL, age INTEGER, gender TEXT,
        goal TEXT NOT NULL DEFAULT 'maintenance',
        activity_level TEXT NOT NULL DEFAULT 'moderate',
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
      );
    `);
    const columns = new Set((await tx.all('PRAGMA table_info(users)')).map((column) => column.name));
    const additions = {
      age: 'INTEGER', gender: 'TEXT',
      goal: "TEXT NOT NULL DEFAULT 'maintenance'",
      activity_level: "TEXT NOT NULL DEFAULT 'moderate'",
    };
    for (const [name, definition] of Object.entries(additions)) {
      if (!columns.has(name)) await tx.exec(`ALTER TABLE users ADD COLUMN ${name} ${definition}`);
    }
    await tx.exec(`
      CREATE TABLE IF NOT EXISTS user_metrics (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        weight_kg REAL NOT NULL, height_cm REAL, body_fat_percent REAL,
        chest_cm REAL, waist_cm REAL, hips_cm REAL, biceps_cm REAL, thighs_cm REAL,
        notes TEXT,
        recorded_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
      );
      CREATE INDEX IF NOT EXISTS metrics_user_date ON user_metrics(user_id, recorded_at DESC, id DESC);
      CREATE TABLE IF NOT EXISTS chat_messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
        content TEXT NOT NULL,
        mode TEXT NOT NULL DEFAULT 'offline' CHECK (mode IN ('offline', 'llm')),
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
      );
      CREATE INDEX IF NOT EXISTS chat_user_id ON chat_messages(user_id, id DESC);
      PRAGMA user_version = 1;
    `);
  });
}

module.exports = { openDatabase };
