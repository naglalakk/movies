import seed from '../../../notes/movies.txt?raw';

const ADDED_KEY = 'movies:added:v1';
const REMOVED_KEY = 'movies:removed:v1';
const WATCHED_KEY = 'movies:watched:v1';

const load = (key) => JSON.parse(localStorage.getItem(key) ?? '[]');
const save = (key, value) => localStorage.setItem(key, JSON.stringify(value));
const norm = (title) => title.trim().toLowerCase();

// The text file is the source of truth for the starting list; additions and
// removals made in the app are kept separately in localStorage.
function parseSeed(text) {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !/^=+$/.test(l) && l.toLowerCase() !== 'watch')
    .map((title) => ({ title }));
}

const seeded = parseSeed(seed);
const added = load(ADDED_KEY);
const removed = load(REMOVED_KEY); // normalized titles of seeded movies hidden by the user

export const library = $state({
  movies: [...seeded.filter((m) => !removed.includes(norm(m.title))), ...added],
});

export function addMovie({ title, tmdbId }) {
  if (library.movies.some((m) => (tmdbId && m.tmdbId === tmdbId) || norm(m.title) === norm(title))) return false;
  const movie = { title, tmdbId };
  library.movies.push(movie);
  added.push(movie);
  save(ADDED_KEY, added);

  // Re-adding a previously removed seed title brings it back.
  const i = removed.indexOf(norm(title));
  if (i !== -1) {
    removed.splice(i, 1);
    save(REMOVED_KEY, removed);
  }
  return true;
}

export function removeMovie(movie) {
  library.movies = library.movies.filter((m) => m !== movie);
  const i = added.findIndex((m) => norm(m.title) === norm(movie.title));
  if (i !== -1) {
    added.splice(i, 1);
    save(ADDED_KEY, added);
  } else {
    removed.push(norm(movie.title));
    save(REMOVED_KEY, removed);
  }
}

// Watched state is keyed by normalized title so it works for seeded and added movies alike.
const watched = $state(Object.fromEntries(load(WATCHED_KEY).map((k) => [k, true])));

export const isWatched = (movie) => Boolean(watched[norm(movie.title)]);

export function toggleWatched(movie) {
  const key = norm(movie.title);
  if (watched[key]) delete watched[key];
  else watched[key] = true;
  save(WATCHED_KEY, Object.keys(watched));
}

// Genres come from TMDB lookups and are filled in as they resolve.
const genres = $state({});

export const genresOf = (movie) => genres[norm(movie.title)] ?? [];
export const setGenres = (movie, list) => (genres[norm(movie.title)] = list);
