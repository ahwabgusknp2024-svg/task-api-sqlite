// server.js
// The same CRUD API as Assignment 1 (GET/POST/PUT/DELETE /tasks), except
// every route now talks to SQLite through `db` instead of pushing/splicing
// an in-memory array. URLs, request bodies, and response shapes are
// unchanged on purpose — only the storage layer changed.

const express = require("express");
const db = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Turn a raw SQLite row (done: 0/1) into the JSON shape clients expect
// (done: true/false).
function serialize(row) {
  return {
    id: row.id,
    title: row.title,
    done: !!row.done,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

// ---------------------------------------------------------------------
// Stage 1 — Read from the database
// ---------------------------------------------------------------------

// GET /tasks
// GET /tasks?done=true            (optional extra: filter)
// GET /tasks?search=milk          (optional extra: search)
// GET /tasks?sort=title           (optional extra: sort alphabetically)
app.get("/tasks", (req, res) => {
  const { done, search, sort } = req.query;

  let sql = "SELECT * FROM tasks";
  const conditions = [];
  const params = [];

  if (done === "true" || done === "false") {
    conditions.push("done = ?");
    params.push(done === "true" ? 1 : 0);
  }

  if (search) {
    conditions.push("title LIKE ?");
    params.push(`%${search}%`);
  }

  if (conditions.length) {
    sql += " WHERE " + conditions.join(" AND ");
  }

  sql += sort === "title" ? " ORDER BY title ASC" : " ORDER BY id ASC";

  const rows = db.prepare(sql).all(...params);
  res.json(rows.map(serialize));
});

// GET /stats  (optional extra: statistics using SQL's COUNT())
app.get("/stats", (req, res) => {
  const total = db.prepare("SELECT COUNT(*) AS n FROM tasks").get().n;
  const done = db
    .prepare("SELECT COUNT(*) AS n FROM tasks WHERE done = 1")
    .get().n;

  res.json({ total, done, remaining: total - done });
});

// GET /tasks/:id
app.get("/tasks/:id", (req, res) => {
  const row = db
    .prepare("SELECT * FROM tasks WHERE id = ?")
    .get(req.params.id);

  if (!row) {
    return res.status(404).json({ error: "Task not found" });
  }

  res.json(serialize(row));
});

// ---------------------------------------------------------------------
// Stage 2 — Create new tasks
// ---------------------------------------------------------------------

// POST /tasks   body: { "title": "..." }
app.post("/tasks", (req, res) => {
  const { title } = req.body || {};

  if (!title || typeof title !== "string" || !title.trim()) {
    return res.status(400).json({ error: "Title is required" });
  }

  const result = db
    .prepare("INSERT INTO tasks (title, done) VALUES (?, 0)")
    .run(title.trim());

  const created = db
    .prepare("SELECT * FROM tasks WHERE id = ?")
    .get(result.lastInsertRowid);

  res.status(201).json(serialize(created));
});

// ---------------------------------------------------------------------
// Stage 3 — Update and delete
// ---------------------------------------------------------------------

// PUT /tasks/:id   body: { "title"?: "...", "done"?: true|false }
app.put("/tasks/:id", (req, res) => {
  const existing = db
    .prepare("SELECT * FROM tasks WHERE id = ?")
    .get(req.params.id);

  if (!existing) {
    return res.status(404).json({ error: "Task not found" });
  }

  const { title, done } = req.body || {};

  if (title !== undefined && (typeof title !== "string" || !title.trim())) {
    return res.status(400).json({ error: "Title must be a non-empty string" });
  }

  const newTitle = title !== undefined ? title.trim() : existing.title;
  const newDone = done !== undefined ? (done ? 1 : 0) : existing.done;

  db.prepare(
    "UPDATE tasks SET title = ?, done = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(newTitle, newDone, req.params.id);

  const updated = db
    .prepare("SELECT * FROM tasks WHERE id = ?")
    .get(req.params.id);

  res.json(serialize(updated));
});

// DELETE /tasks/:id
app.delete("/tasks/:id", (req, res) => {
  const result = db.prepare("DELETE FROM tasks WHERE id = ?").run(req.params.id);

  if (result.changes === 0) {
    return res.status(404).json({ error: "Task not found" });
  }

  res.status(204).send();
});

app.listen(PORT, () => {
  console.log(`Task API listening on http://localhost:${PORT}`);
  console.log(`Database file: ${__dirname}/tasks.db`);
});