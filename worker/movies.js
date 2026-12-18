import seedText from '../notes/movies.txt?raw';

const keyOf = (title) => title.trim().toLowerCase();
const json = (data, status = 200) => Response.json(data, { status });

function parseSeed(text) {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !/^=+$/.test(l) && l.toLowerCase() !== 'watch');
}

// notes/movies.txt seeds the shared list once, on first load.
async function seedOnce(env) {
  if (await env.DB.prepare("SELECT 1 FROM meta WHERE key = 'seeded'").first()) return;
  const insert = env.DB.prepare('INSERT OR IGNORE INTO movies (title, title_key) VALUES (?, ?)');
  await env.DB.batch([
    ...parseSeed(seedText).map((t) => insert.bind(t, keyOf(t))),
    env.DB.prepare("INSERT OR IGNORE INTO meta (key, value) VALUES ('seeded', '1')"),
  ]);
}

/** Everything the app needs in one round trip. */
export async function library(env, user) {
  await seedOnce(env);
  const [movies, watches, users] = await env.DB.batch([
    env.DB.prepare('SELECT id, title, tmdb_id AS tmdbId FROM movies ORDER BY id'),
    env.DB.prepare('SELECT movie_id AS movieId, user_id AS userId FROM watches'),
    env.DB.prepare('SELECT id, name FROM users ORDER BY id'),
  ]);

  const watchedBy = new Map();
  for (const { movieId, userId } of watches.results) {
    watchedBy.set(movieId, [...(watchedBy.get(movieId) ?? []), userId]);
  }
  return json({
    me: { id: user.id, name: user.name },
    users: users.results,
    movies: movies.results.map((m) => ({ ...m, watchedBy: watchedBy.get(m.id) ?? [] })),
  });
}

export async function addMovie(env, user, body) {
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const tmdbId = Number.isInteger(body.tmdbId) ? body.tmdbId : null;
  if (!title || title.length > 200) return json({ error: 'invalid title' }, 400);

  const dup = await env.DB.prepare('SELECT id FROM movies WHERE title_key = ?1 OR (?2 IS NOT NULL AND tmdb_id = ?2)')
    .bind(keyOf(title), tmdbId)
    .first();
  if (dup) return json({ id: dup.id, duplicate: true });

  const row = await env.DB.prepare(
    'INSERT INTO movies (title, title_key, tmdb_id, added_by) VALUES (?, ?, ?, ?) RETURNING id, title, tmdb_id AS tmdbId',
  )
    .bind(title, keyOf(title), tmdbId, user.id)
    .first();
  return json({ ...row, watchedBy: [] }, 201);
}

export async function removeMovie(env, id) {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM watches WHERE movie_id = ?').bind(id),
    env.DB.prepare('DELETE FROM movies WHERE id = ?').bind(id),
  ]);
  return json({ ok: true });
}

const exists = (env, id) => env.DB.prepare('SELECT 1 FROM movies WHERE id = ?').bind(id).first();

/** Marks the movie watched/unwatched for the caller only. */
export async function setWatched(env, user, id, body) {
  if (typeof body.watched !== 'boolean') return json({ error: 'watched must be a boolean' }, 400);
  if (!(await exists(env, id))) return json({ error: 'not found' }, 404);

  await (body.watched
    ? env.DB.prepare('INSERT OR IGNORE INTO watches (user_id, movie_id) VALUES (?, ?)')
    : env.DB.prepare('DELETE FROM watches WHERE user_id = ? AND movie_id = ?')
  )
    .bind(user.id, id)
    .run();
  return json({ ok: true });
}

/** Points a movie at a different TMDB entry. */
export async function fixMatch(env, id, body) {
  if (!Number.isInteger(body.tmdbId)) return json({ error: 'tmdbId must be an integer' }, 400);
  if (!(await exists(env, id))) return json({ error: 'not found' }, 404);

  const taken = await env.DB.prepare('SELECT 1 FROM movies WHERE tmdb_id = ? AND id != ?').bind(body.tmdbId, id).first();
  if (taken) return json({ error: 'another movie already uses that match' }, 409);

  await env.DB.prepare('UPDATE movies SET tmdb_id = ? WHERE id = ?').bind(body.tmdbId, id).run();
  return json({ ok: true });
}
