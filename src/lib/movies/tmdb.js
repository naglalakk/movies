// TMDB client: resolves a title to details (overview, rating, trailer, poster).
// Results are cached in localStorage so each title is fetched at most once.
const KEY = import.meta.env.VITE_TMDB_KEY;
const API = 'https://api.themoviedb.org/3';
const CACHE_KEY = 'movies:tmdb-cache:v1';

export const hasKey = Boolean(KEY);

const cache = new Map(Object.entries(JSON.parse(localStorage.getItem(CACHE_KEY) ?? '{}')));
const inflight = new Map();

function persist() {
  localStorage.setItem(CACHE_KEY, JSON.stringify(Object.fromEntries(cache)));
}

async function get(path, params = {}) {
  const url = new URL(API + path);
  url.search = new URLSearchParams({ api_key: KEY, ...params });
  const res = await fetch(url);
  if (!res.ok) throw new Error(`TMDB ${res.status}`);
  return res.json();
}

function shape(d) {
  const trailer =
    d.videos?.results.find((v) => v.site === 'YouTube' && v.type === 'Trailer' && v.official) ??
    d.videos?.results.find((v) => v.site === 'YouTube' && v.type === 'Trailer');
  return {
    tmdbId: d.id,
    title: d.title,
    year: d.release_date?.slice(0, 4),
    runtime: d.runtime,
    genres: d.genres?.map((g) => g.name) ?? [],
    overview: d.overview,
    tagline: d.tagline,
    rating: d.vote_average ? Math.round(d.vote_average * 10) / 10 : null,
    votes: d.vote_count,
    poster: d.poster_path ? `https://image.tmdb.org/t/p/w342${d.poster_path}` : null,
    backdrop: d.backdrop_path ? `https://image.tmdb.org/t/p/w780${d.backdrop_path}` : null,
    trailerKey: trailer?.key ?? null,
  };
}

/** Look up a movie by title (or known tmdbId). Returns null when nothing matches. */
export function lookup(title, tmdbId) {
  const k = tmdbId ? `id:${tmdbId}` : `q:${title.trim().toLowerCase()}`;
  if (cache.has(k)) return Promise.resolve(cache.get(k));
  if (inflight.has(k)) return inflight.get(k);

  const p = (async () => {
    let id = tmdbId;
    if (!id) {
      const { results } = await get('/search/movie', { query: title });
      id = results[0]?.id;
      if (!id) return null;
    }
    const data = shape(await get(`/movie/${id}`, { append_to_response: 'videos' }));
    cache.set(k, data);
    persist();
    return data;
  })().finally(() => inflight.delete(k));

  inflight.set(k, p);
  return p;
}

/** Search for candidates, used when adding a movie. */
export async function search(query) {
  const { results } = await get('/search/movie', { query });
  return results.slice(0, 6).map((r) => ({
    tmdbId: r.id,
    title: r.title,
    year: r.release_date?.slice(0, 4),
    poster: r.poster_path ? `https://image.tmdb.org/t/p/w92${r.poster_path}` : null,
  }));
}
