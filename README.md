# Movies

A small Svelte app for browsing a shared movie collection. Click a movie to see its description, rating, genres, runtime and trailer.

## Setup

```bash
npm install
cp .env.example .env   # then add your TMDB key
npm run dev
```

Movie details come from [TMDB](https://www.themoviedb.org/). Get a free API key at <https://www.themoviedb.org/settings/api> and set it as `VITE_TMDB_KEY` in `.env`. Without a key the app still lists titles, but shows no posters or details.

## Scripts

| Command           | Description                  |
| ----------------- | ---------------------------- |
| `npm run dev`     | Start the dev server         |
| `npm run build`   | Build for production (`dist/`) |
| `npm run preview` | Preview the production build |

## How it works

- **Starting list:** `notes/movies.txt`, one title per line. Edit it to change the base collection.
- **Added movies:** the search box adds movies via TMDB. These are stored in the browser's `localStorage`, not in the txt file, so they are per-browser.
- **Caching:** TMDB lookups are cached in `localStorage`, so each title is fetched once.
- **Matching:** a title is matched to the top TMDB search result, so ambiguous titles may match the wrong film.

## Layout

```
src/
  App.svelte            page: header, grid, detail modal
  lib/movies/
    store.svelte.js     movie list (seed file + added movies)
    tmdb.js             TMDB client and cache
    MovieCard.svelte    poster tile
    MovieDetail.svelte  detail modal with trailer
    AddMovie.svelte     search and add
notes/movies.txt        seed list
```

## Ideas

- Watched / unwatched status
- Filter by genre or rating
- Fix a wrong TMDB match
- Shared storage so everyone sees the same additions
