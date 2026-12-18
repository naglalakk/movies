# Movies

A small Svelte app for browsing a shared movie collection. Click a movie to see its description, rating, genres, runtime and trailer.

## Setup

```bash
npm install
cp .env.example .env          # add your TMDB key
cp .dev.vars.example .dev.vars # local dev: skip the Access check
npm run db:migrate            # create the local D1 database
npm run dev
```

`npm run dev` runs the app and the API (a Cloudflare Worker with a local D1 database) together. Open the URL it prints.

Movie details come from [TMDB](https://www.themoviedb.org/). Get a free API key at <https://www.themoviedb.org/settings/api> and set it as `VITE_TMDB_KEY` in `.env`. Without a key the app still lists titles, but shows no posters, details, genres or ratings.

## Scripts

| Command                   | Description                                      |
| ------------------------- | ------------------------------------------------ |
| `npm run dev`             | App and API with a local database                |
| `npm run build`           | Build for production (`dist/`)                   |
| `npm run db:migrate`      | Apply migrations to the local database           |
| `npm run db:migrate:remote` | Apply migrations to the production database    |
| `npm run deploy`          | Build and deploy                                 |

## How it works

- **Shared list:** movies and who has watched them live in Cloudflare D1 (SQLite), served by the Worker in `worker/`. Everyone signed in sees the same list.
- **Seed:** `notes/movies.txt` seeds the list once, the first time the API is loaded. After that the database is the source of truth.
- **No accounts:** it's one shared list and one shared "watched" flag per movie. Cloudflare Access only decides who may open the site.
- **Filters:** watched / to watch, genre tags, minimum TMDB rating.
- **Wrong match?** Open a movie and click "Wrong movie?" to pick a different TMDB entry.
- **Caching:** TMDB lookups are cached in the browser's `localStorage`, so each title is fetched once.
- **Old local data:** movies you added and watched marks stored in this browser by earlier versions are imported once on first load.

## Auth

The app has no accounts. In production the site sits behind [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/policies/access/), which handles login and an email allow-list. The Worker verifies Access's signed JWT on every API call and refuses anything else, so it fails closed when Access isn't configured.

1. Create the database: `npx wrangler d1 create movies`, then put the printed `database_id` in `wrangler.jsonc`.
2. Zero Trust dashboard → Access → Applications → add a self-hosted app for your Worker's URL, with an Allow policy for the emails that may use it.
3. Copy the application's **AUD tag** and your **team domain** (`<team>.cloudflareaccess.com`) into `ACCESS_AUD` and `ACCESS_TEAM_DOMAIN` in `wrangler.jsonc`.
4. Merge to deploy. CI applies migrations before deploying.

Locally, `DEV_NO_AUTH=1` in `.dev.vars` skips the check.

## Deploy

Merging to `main` builds, applies database migrations and deploys to Cloudflare automatically (`.github/workflows/deploy.yml`). Pull requests only run the build. Add these repo secrets under Settings → Secrets and variables → Actions:

| Secret                  | Value                                                        |
| ----------------------- | ------------------------------------------------------------ |
| `CLOUDFLARE_API_TOKEN`  | API token with the "Edit Cloudflare Workers" template        |
| `CLOUDFLARE_ACCOUNT_ID` | Account ID from the Cloudflare dashboard                     |
| `VITE_TMDB_KEY`         | Your TMDB API key (baked into the public bundle at build time) |

The API token also needs **D1: Edit** so CI can run migrations. Manual deploy: `npm run deploy`.

## Layout

```
worker/
  index.js              router, CSRF guard
  auth.js               Cloudflare Access JWT check
  movies.js             library, add, remove, watched, fix match
migrations/             D1 schema
src/
  App.svelte            page: header, filters, grid, detail modal
  lib/http.js           JSON fetch helper for the API
  lib/movies/
    store.svelte.js     shared library state and actions
    tmdb.js             TMDB client and cache
    MovieCard.svelte    poster tile
    MovieDetail.svelte  detail modal with trailer, watched, fix match
    MatchPicker.svelte  TMDB search + pick (add and fix match)
    AddMovie.svelte     add a movie
    GenreFilter.svelte  genre tags
    RatingFilter.svelte minimum rating
  lib/toast/            toast notifications
notes/movies.txt        seed list
```

## Ideas

- Proxy TMDB through the Worker so the API key stays server-side
- Our own ratings (stars) on top of the TMDB score
