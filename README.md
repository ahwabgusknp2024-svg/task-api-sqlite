# Task API — SQLite Edition

A CRUD API for managing tasks, backed by a real SQLite database instead of
an in-memory array. This is the Week 3 continuation of the in-memory Task
API from Assignment 1 — **the API surface hasn't changed at all**, only
the storage layer underneath it.

## Why SQLite

- Zero setup: no separate database server to install or run.
- The whole database lives in a single file (`tasks.db`) that gets created
  automatically the first time the app runs.
- Perfect for learning SQL and for small projects, while using the exact
  same relational concepts (tables, rows, `SELECT`/`INSERT`/`UPDATE`/`DELETE`)
  you'd use with Postgres or MySQL later.

## Where the database file is stored

`tasks.db` is created in the project root (same folder as `server.js`) the
first time you run the app. It is git-ignored — everyone who clones the
repo gets a fresh, auto-seeded database on their own machine.

## How to start the project

```bash
npm install
npm start
```

The server starts on `http://localhost:3000`. On first run it will:

1. Create `tasks.db` if it doesn't exist.
2. Create the `tasks` table if it doesn't exist.
3. Insert 3 example tasks — but only if the table is currently empty, so
   restarting the server never duplicates them.

## API Reference

| Method | Route                | Description                          |
|--------|-----------------------|---------------------------------------|
| GET    | `/tasks`              | List all tasks                        |
| GET    | `/tasks?done=true`     | Filter by completion status           |
| GET    | `/tasks?search=milk`   | Search titles (SQL `LIKE`)            |
| GET    | `/tasks?sort=title`    | Sort alphabetically                   |
| GET    | `/tasks/:id`           | Get a single task (404 if missing)    |
| POST   | `/tasks`               | Create a task, body: `{ "title": "" }`|
| PUT    | `/tasks/:id`           | Update a task's `title` and/or `done` |
| DELETE | `/tasks/:id`           | Delete a task                         |
| GET    | `/stats`               | `{ total, done, remaining }`          |

Missing/invalid `title` on create or update → `400`.
Unknown `id` → `404 { "error": "Task not found" }`.

## Database viewer screenshot

> _Add a screenshot here of `tasks.db` opened in DB Browser for SQLite,
> showing the `tasks` table and its rows._

`![tasks table in DB Browser for SQLite](screenshot.png)`

## Example SQL query I ran manually

```sql
SELECT * FROM tasks WHERE done = 1;
```

This returned all tasks currently marked as completed, confirming that
updates made through the API (`PUT /tasks/:id` with `"done": true`) are
immediately reflected in the underlying database rows.

## Schema

```sql
CREATE TABLE tasks (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  title      TEXT NOT NULL,
  done       INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
```

## Project structure

```
task-api-sqlite/
├── db.js         # Stage 0: DB connection, table creation, seeding
├── server.js      # Stages 1-3: all CRUD routes, now SQL-backed
├── package.json
└── README.md
```