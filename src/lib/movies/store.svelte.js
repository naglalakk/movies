import { api } from '../http.js';
import { notify } from '../toast/toast.svelte.js';

const norm = (title) => title.trim().toLowerCase();

// The list lives on the server and is shared by everyone; `watched` is one flag per movie.
export const library = $state({ movies: [], status: 'loading' });

// TMDB-derived facts (genres, rating) used for filtering, filled as lookups resolve.
const meta = $state({});
export const metaOf = (movie) => meta[movie.id] ?? { genres: [], rating: null };
export const setMeta = (movie, value) => (meta[movie.id] = value);

async function fetchLibrary() {
  const d = await api('/api/library');
  Object.assign(library, { movies: d.movies, status: 'ready' });
  return d;
}

export async function loadLibrary() {
  try {
    await fetchLibrary();
    if (await importLegacy()) await fetchLibrary();
  } catch {
    library.status = 'error';
  }
}

// One-time import of what earlier versions kept in this browser's localStorage.
// Removals are not imported: removing is now shared, so replaying them could delete for everyone.
const LEGACY = { added: 'movies:added:v1', removed: 'movies:removed:v1', watched: 'movies:watched:v1' };
const readLegacy = (key) => JSON.parse(localStorage.getItem(key) ?? '[]');

async function importLegacy() {
  const added = readLegacy(LEGACY.added);
  const watched = readLegacy(LEGACY.watched);
  try {
    if (added.length || watched.length) {
      await Promise.all(added.map(({ title, tmdbId }) => api('/api/movies', { method: 'POST', body: { title, tmdbId } })));
      const d = await api('/api/library');
      const ids = d.movies.filter((m) => watched.includes(norm(m.title)) && !m.watched).map((m) => m.id);
      await Promise.all(ids.map((id) => api(`/api/movies/${id}/watched`, { method: 'PUT', body: { watched: true } })));
    }
  } catch {
    return false; // keep the local data and try again next load
  }
  const had = Object.values(LEGACY).some((k) => localStorage.getItem(k));
  Object.values(LEGACY).forEach((k) => localStorage.removeItem(k));
  if (had && (added.length || watched.length)) notify('Imported your saved movies from this browser');
  return had;
}

export const isWatched = (movie) => movie.watched;

/** Returns 'added', 'duplicate' or 'error'. */
export async function addMovie({ title, tmdbId }) {
  try {
    const res = await api('/api/movies', { method: 'POST', body: { title, tmdbId } });
    if (res.duplicate) return 'duplicate';
    library.movies.push(res);
    return 'added';
  } catch {
    notify("Couldn't add that movie — try again");
    return 'error';
  }
}

export async function removeMovie(movie) {
  const before = library.movies;
  library.movies = before.filter((m) => m.id !== movie.id);
  try {
    await api(`/api/movies/${movie.id}`, { method: 'DELETE' });
  } catch {
    library.movies = before;
    notify("Couldn't remove that movie — try again");
  }
}

export async function toggleWatched(movie) {
  const next = !movie.watched;
  movie.watched = next;
  try {
    await api(`/api/movies/${movie.id}/watched`, { method: 'PUT', body: { watched: next } });
  } catch {
    movie.watched = !next;
    notify("Couldn't save that — try again");
  }
}

/** Points the movie at a different TMDB entry. Returns true on success. */
export async function fixMatch(movie, tmdbId) {
  try {
    await api(`/api/movies/${movie.id}`, { method: 'PATCH', body: { tmdbId } });
    movie.tmdbId = tmdbId;
    delete meta[movie.id];
    return true;
  } catch (e) {
    notify(e.status === 409 ? 'Another movie already uses that match' : "Couldn't change the match — try again");
    return false;
  }
}
