<script>
  import { library, loadLibrary, addMovie, removeMovie, isWatched, metaOf, setMeta } from './lib/movies/store.svelte.js';
  import Toasts from './lib/toast/Toasts.svelte';
  import { notify } from './lib/toast/toast.svelte.js';
  import MovieCard from './lib/movies/MovieCard.svelte';
  import MovieDetail from './lib/movies/MovieDetail.svelte';
  import AddMovie from './lib/movies/AddMovie.svelte';
  import GenreFilter from './lib/movies/GenreFilter.svelte';
  import RatingFilter from './lib/movies/RatingFilter.svelte';
  import { lookup, hasKey } from './lib/movies/tmdb.js';

  let selected = $state(null);
  let filter = $state('all');
  let selectedGenres = $state([]);
  let minRating = $state(0);

  loadLibrary();

  // Resolve every movie (not just visible cards) so genre tags cover the whole list.
  $effect(() => {
    if (!hasKey) return;
    for (const m of library.movies) {
      lookup(m.title, m.tmdbId).then((d) => d && setMeta(m, { genres: d.genres, rating: d.rating })).catch(() => {});
    }
  });

  const genreList = $derived.by(() => {
    const tally = {};
    for (const m of library.movies) for (const g of metaOf(m).genres) tally[g] = (tally[g] ?? 0) + 1;
    return Object.entries(tally)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  });

  const watchedCount = $derived(library.movies.filter(isWatched).length);
  const counts = $derived({
    all: library.movies.length,
    todo: library.movies.length - watchedCount,
    watched: watchedCount,
  });
  const visible = $derived(
    library.movies.filter(
      (m) =>
        (filter === 'all' || (filter === 'watched') === isWatched(m)) &&
        (!selectedGenres.length || metaOf(m).genres.some((g) => selectedGenres.includes(g))) &&
        (!minRating || (metaOf(m).rating ?? 0) >= minRating),
    ),
  );
  const tabs = [
    ['all', 'All'],
    ['todo', 'To watch'],
    ['watched', 'Watched'],
  ];
</script>

<main>
  <header>
    <div class="title">
      <h1>Movies</h1>
      {#if library.me}<span class="me">{library.me.name}</span>{/if}
    </div>
    <AddMovie />
    <div class="controls">
      <div class="tabs" role="group" aria-label="Filter movies">
        {#each tabs as [id, label]}
          <button class:active={filter === id} aria-pressed={filter === id} onclick={() => (filter = id)}>
            {label} <span>{counts[id]}</span>
          </button>
        {/each}
      </div>
      {#if hasKey}<RatingFilter bind:selected={minRating} />{/if}
    </div>
    {#if genreList.length}
      <GenreFilter genres={genreList} bind:selected={selectedGenres} />
    {/if}
  </header>

  {#if library.status === 'error'}
    <p class="empty">Couldn't reach the server. <button class="retry" onclick={loadLibrary}>Try again</button></p>
  {/if}

  <section class="grid">
    {#each visible as movie (movie.id)}
      <MovieCard {movie} onselect={(m) => (selected = m)} />
    {/each}
  </section>
  {#if library.status === 'ready' && !visible.length}
    <p class="empty">{selectedGenres.length || minRating || filter !== 'all' ? 'No movies match these filters.' : 'No movies yet.'}</p>
  {/if}

  {#if selected}
    <MovieDetail movie={selected} onclose={() => (selected = null)}
      onremove={(m) => {
        removeMovie(m);
        selected = null;
        notify(`Removed "${m.title}"`, {
          action: { label: 'Undo', run: () => addMovie({ title: m.title, tmdbId: m.tmdbId }) },
        });
      }}
    />
  {/if}
  <footer>
    This product uses the TMDB API but is not endorsed or certified by <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer">TMDB</a>.
  </footer>
</main>

<Toasts />

<style>
  main { max-width: 1100px; margin: 0 auto; padding: 1.5rem; }
  header { margin-bottom: 1.5rem; }
  .title { display: flex; align-items: baseline; justify-content: space-between; }
  .me { color: var(--muted); font-size: .9rem; }
  .controls { display: flex; flex-wrap: wrap; gap: .75rem; margin-top: 1rem; }
  .retry { background: none; border: 1px solid var(--border); color: inherit; border-radius: 6px; padding: .25rem .6rem; cursor: pointer; }
  .tabs { display: inline-flex; background: var(--surface); border-radius: 8px; padding: 3px; gap: 2px; }
  .tabs button { background: none; border: 0; color: var(--muted); padding: .4rem .9rem; border-radius: 6px; cursor: pointer; font: inherit; }
  .tabs button span { font-size: .8em; opacity: .7; }
  .tabs button.active { background: var(--accent-soft); color: var(--on-accent); }
  footer { margin-top: 3rem; color: var(--muted); font-size: .8rem; text-align: center; }
  footer a { color: inherit; }
  .empty { color: var(--muted); text-align: center; margin-top: 3rem; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 1.25rem; }
</style>
