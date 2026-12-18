CREATE TABLE users (
  id         INTEGER PRIMARY KEY,
  email      TEXT NOT NULL UNIQUE,
  name       TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE movies (
  id         INTEGER PRIMARY KEY,
  title      TEXT NOT NULL,
  title_key  TEXT NOT NULL UNIQUE,
  tmdb_id    INTEGER UNIQUE,
  added_by   INTEGER REFERENCES users (id),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- One row per (person, movie) the person has watched.
CREATE TABLE watches (
  user_id    INTEGER NOT NULL REFERENCES users (id),
  movie_id   INTEGER NOT NULL REFERENCES movies (id) ON DELETE CASCADE,
  watched_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, movie_id)
);
CREATE INDEX watches_movie ON watches (movie_id);

-- Small key/value table; 'seeded' stops notes/movies.txt re-importing after deletes.
CREATE TABLE meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
