// db.js
// Stage 0 — Create your database
//
// Sets up (or connects to) tasks.db, creates the `tasks` table if it
// doesn't exist yet, and seeds 3 example tasks the very first time the
// table is empty. Every other file just imports `db` from here and runs
// SQL against it — nothing else in the app should know how the file is
// stored on disk.
//
// NOTE: Using Node's built-in `node:sqlite` module instead of the
// `better-sqlite3` package. better-sqlite3 needs to compile native C++
// code (via node-gyp), which requires Visual Studio Build Tools on
// Windows — a heavy, error-prone install. node:sqlite ships with Node
// itself (stable since Node 22.5+), so there's nothing to compile and
// nothing extra to install.

const path = require("path");
const { DatabaseSync } = require("node:sqlite");

const DB_PATH = path.join(__dirname, "tasks.db");

const db = new DatabaseSync(DB_PATH);

// Recommended pragma for a single-file app server: better crash-safety.
// node:sqlite has no db.pragma() helper, so run it as a plain statement.
db.exec("PRAGMA journal_mode = WAL;");

function init() {
  // Create the table if it doesn't already exist.
  db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      title      TEXT NOT NULL,
      done       INTEGER NOT NULL DEFAULT 0,   -- SQLite has no real boolean, 0/1
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Insert three example tasks only if the table is empty.
  const { count } = db.prepare("SELECT COUNT(*) AS count FROM tasks").get();

  if (count === 0) {
    const insert = db.prepare(
      "INSERT INTO tasks (title, done) VALUES (?, ?)"
    );

    // node:sqlite has no db.transaction() helper like better-sqlite3.
    // Wrap the seed inserts in a plain SQL transaction instead.
    db.exec("BEGIN");
    try {
      const tasks = [
        { title: "Buy milk", done: 0 },
        { title: "Read chapter 3", done: 0 },
        { title: "Walk the dog", done: 1 },
      ];
      for (const t of tasks) insert.run(t.title, t.done ? 1 : 0);
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    console.log("Seeded 3 example tasks into tasks.db");
  }
}

init();

module.exports = db;