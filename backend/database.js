/**
 * database.js — sql.js wrapper
 *
 * Usage:
 *   In server.js:   await require('./database').initDatabase();
 *   In routes:      const db = require('./database');  db.prepare(sql).get(...)
 */
const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'taskflow.db');

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'member',
    avatar_color TEXT DEFAULT '#6366f1',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    color TEXT DEFAULT '#6366f1',
    status TEXT DEFAULT 'active',
    owner_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS project_members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    role TEXT NOT NULL DEFAULT 'member',
    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(project_id, user_id),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'todo',
    priority TEXT DEFAULT 'medium',
    project_id INTEGER NOT NULL,
    assignee_id INTEGER,
    creator_id INTEGER NOT NULL,
    due_date DATE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (assignee_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (creator_id) REFERENCES users(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS task_comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    task_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`,
];

// ─── Internal state ────────────────────────────────────────────────────────
let _sqlDb = null;

function persist() {
  if (!_sqlDb) return;
  fs.writeFileSync(DB_PATH, Buffer.from(_sqlDb.export()));
}

// ─── Public API (matches better-sqlite3 surface used in routes) ────────────
const db = {
  /**
   * Returns a statement-like object with .get(), .all(), .run()
   * Accepts variadic args: stmt.get(a, b)  OR  stmt.get([a, b])
   */
  prepare(sql) {
    return {
      get(...args) {
        if (!_sqlDb) throw new Error('DB not ready');
        const params = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
        const stmt = _sqlDb.prepare(sql);
        stmt.bind(params);
        const row = stmt.step() ? stmt.getAsObject() : undefined;
        stmt.free();
        return row;
      },
      all(...args) {
        if (!_sqlDb) throw new Error('DB not ready');
        const params = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
        const stmt = _sqlDb.prepare(sql);
        stmt.bind(params);
        const rows = [];
        while (stmt.step()) rows.push(stmt.getAsObject());
        stmt.free();
        return rows;
      },
      run(...args) {
        if (!_sqlDb) throw new Error('DB not ready');
        const params = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
        _sqlDb.run(sql, params);
        const changes = _sqlDb.getRowsModified();
        // Must read last_insert_rowid BEFORE persist() — export() resets it
        const idStmt = _sqlDb.prepare('SELECT last_insert_rowid() AS id');
        idStmt.step();
        const lastInsertRowid = idStmt.getAsObject().id ?? null;
        idStmt.free();
        persist();
        return { lastInsertRowid, changes };
      },
    };
  },

  exec(sql) {
    if (!_sqlDb) throw new Error('DB not ready');
    _sqlDb.run(sql);
    persist();
  },

  // ── Bootstrap ────────────────────────────────────────────────────────────
  async initDatabase() {
    if (_sqlDb) return db;
    const SQL = await initSqlJs();
    _sqlDb = fs.existsSync(DB_PATH)
      ? new SQL.Database(fs.readFileSync(DB_PATH))
      : new SQL.Database();
    SCHEMA.forEach(s => { try { _sqlDb.run(s); } catch (_) {} });
    persist();
    console.log('✅ Database ready:', DB_PATH);
    return db;
  },
};

module.exports = db;
