-- One shared list: "watched" is a single flag for everyone (watched_at IS NULL = not watched).
CREATE TABLE movies (
  id         INTEGER PRIMARY KEY,
  title      TEXT NOT NULL,
  title_key  TEXT NOT NULL UNIQUE,
  tmdb_id    INTEGER UNIQUE,
  watched_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Small key/value table; 'seeded' stops notes/movies.txt re-importing after deletes.
CREATE TABLE meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
