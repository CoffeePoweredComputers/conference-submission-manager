const fs = require('fs');
const path = require('path');
const db = require('./connection');

function migrate() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      name TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  const migrationsDir = path.join(__dirname, 'migrations');
  const files = fs.readdirSync(migrationsDir)
    .filter(f => f.endsWith('.sql'))
    .sort();

  const applied = new Set(
    db.prepare('SELECT name FROM _migrations').all().map(r => r.name)
  );

  const pending = files.filter(f => !applied.has(f));
  if (pending.length === 0) return;

  // Each migration runs in its own transaction together with its
  // _migrations row, so a failing migration leaves no partial schema behind.
  const applyMigration = db.transaction((file) => {
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
    db.exec(sql);
    db.prepare('INSERT INTO _migrations (name) VALUES (?)').run(file);
  });

  // Migrations that rebuild tables (create new, copy, drop, rename) need
  // foreign key enforcement off, and the pragma cannot change inside a
  // transaction, so it is toggled around the whole run.
  db.pragma('foreign_keys = OFF');
  try {
    for (const file of pending) {
      applyMigration(file);
      console.log(`Applied migration: ${file}`);
    }

    const violations = db.pragma('foreign_key_check');
    if (violations.length > 0) {
      throw new Error(`Foreign key violations after migrating: ${JSON.stringify(violations)}`);
    }
  } finally {
    db.pragma('foreign_keys = ON');
  }
}

module.exports = migrate;
