const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'data', 'tren.db');

function getDbConnection() {
  return new sqlite3.Database(DB_PATH, (err) => {
    if (err) {
      console.error('Database connection error:', err.message);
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
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `;

    db.exec(createUsersTable, (err) => {
      if (err) {
        reject(err);
      } else {
        console.log('Database initialized successfully');
        db.close(() => resolve());
      }
    });
  });
}

module.exports = { getDbConnection, initializeDatabase };
