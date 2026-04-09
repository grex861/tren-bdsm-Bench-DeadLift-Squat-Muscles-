const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'data', 'tren.db');

// Single persistent database connection — do NOT close after each query
let db = null;

function getDbConnection() {
  if (!db) {
    db = new sqlite3.Database(DB_PATH, (err) => {
      if (err) {
        console.error('Database connection error:', err.message);
      }
    });
    // Enable WAL mode for better concurrent read/write performance
    db.run('PRAGMA journal_mode = WAL');
    db.run('PRAGMA foreign_keys = ON');
  }
  return db;
}

function closeDatabase() {
  return new Promise((resolve) => {
    if (db) {
      db.close((err) => {
        if (err) console.error('Error closing DB:', err.message);
        db = null;
        resolve();
      });
    } else {
      resolve();
    }
  });
}

function initializeDatabase() {
  return new Promise((resolve, reject) => {
    const db = getDbConnection();

    const createUsersTable = `
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        height_cm REAL,
        weight_kg REAL,
        age INTEGER,
        gender TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `;

    const createUserMetricsTable = `
      CREATE TABLE IF NOT EXISTS user_metrics (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        weight_kg REAL NOT NULL,
        height_cm REAL,
        body_fat_percent REAL,
        chest_cm REAL,
        waist_cm REAL,
        hips_cm REAL,
        biceps_cm REAL,
        thighs_cm REAL,
        notes TEXT,
        recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `;

    db.serialize(() => {
      db.exec(createUsersTable, (err) => {
        if (err && !err.message.includes('already exists')) {
          return reject(err);
        }
        // Add columns if missing (ignore duplicate column errors)
        db.run(`ALTER TABLE users ADD COLUMN age INTEGER`, () => {});
        db.run(`ALTER TABLE users ADD COLUMN gender TEXT`, () => {
          db.exec(createUserMetricsTable, (err) => {
            if (err && !err.message.includes('already exists')) {
              return reject(err);
            }
            console.log('Database initialized successfully');
            resolve();
          });
        });
      });
    });
  });
}

module.exports = { getDbConnection, initializeDatabase };
