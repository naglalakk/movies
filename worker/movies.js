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
export async function library(env) {
  await seedOnce(env);
  const { results } = await env.DB.prepare(
    'SELECT id, title, tmdb_id AS tmdbId, watched_at IS NOT NULL AS watched FROM movies ORDER BY id',
  ).all();
  return json({ movies: results.map((m) => ({ ...m, watched: Boolean(m.watched) })) });
}

export async function addMovie(env, body) {
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const tmdbId = Number.isInteger(body.tmdbId) ? body.tmdbId : null;
  if (!title || title.length > 200) return json({ error: 'invalid title' }, 400);

  const dup = await env.DB.prepare('SELECT id FROM movies WHERE title_key = ?1 OR (?2 IS NOT NULL AND tmdb_id = ?2)')
    .bind(keyOf(title), tmdbId)
    .first();
  if (dup) return json({ id: dup.id, duplicate: true });

  const row = await env.DB.prepare(
    'INSERT INTO movies (title, title_key, tmdb_id) VALUES (?, ?, ?) RETURNING id, title, tmdb_id AS tmdbId',
  )
    .bind(title, keyOf(title), tmdbId)
    .first();
  return json({ ...row, watched: false }, 201);
}

export async function removeMovie(env, id) {
  await env.DB.prepare('DELETE FROM movies WHERE id = ?').bind(id).run();
  return json({ ok: true });
}

const exists = (env, id) => env.DB.prepare('SELECT 1 FROM movies WHERE id = ?').bind(id).first();

/** Marks the movie watched/unwatched for everyone. */
export async function setWatched(env, id, body) {
  if (typeof body.watched !== 'boolean') return json({ error: 'watched must be a boolean' }, 400);
  const { meta } = await env.DB.prepare(
    'UPDATE movies SET watched_at = CASE WHEN ?1 THEN COALESCE(watched_at, CURRENT_TIMESTAMP) END WHERE id = ?2',
  )
    .bind(body.watched ? 1 : 0, id)
    .run();
  return meta.changes ? json({ ok: true }) : json({ error: 'not found' }, 404);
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
