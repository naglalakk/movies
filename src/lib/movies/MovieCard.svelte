<script>
  import { lookup, hasKey } from './tmdb.js';
  import { isWatched, toggleWatched, watchersOf } from './store.svelte.js';

  let { movie, onselect } = $props();
  let info = $state(null);
  const watched = $derived(isWatched(movie));
  const others = $derived(watchersOf(movie).filter((w) => !w.me));

  $effect(() => {
    if (!hasKey) return;
    lookup(movie.title, movie.tmdbId).then((d) => (info = d)).catch(() => {});
  });
</script>

<div class="card" class:watched>
  <div class="poster">
    <button class="open" onclick={() => onselect(movie)} aria-label="Open {movie.title}">
      {#if info?.poster}
        <img src={info.poster} alt="" loading="lazy" />
      {:else}
        <div class="ph">{movie.title}</div>
      {/if}
    </button>
    <button class="pill" onclick={() => toggleWatched(movie)} aria-pressed={watched}>
      <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
        <path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      <span>{watched ? 'Watched' : 'Mark watched'}</span>
    </button>
  </div>
  <button class="name" onclick={() => onselect(movie)}>{info?.title ?? movie.title}</button>
  {#if others.length}
    <span class="others">✓ {others.map((w) => w.name).join(', ')}</span>
  {/if}
</div>

<style>
  .card { display: flex; flex-direction: column; }
  .poster { position: relative; }
  .open { display: block; width: 100%; padding: 0; border: 0; background: none; cursor: pointer; color: inherit; }
  img, .ph { width: 100%; aspect-ratio: 2/3; border-radius: 8px; object-fit: cover; background: var(--surface); display: block; box-sizing: border-box; transition: transform .15s, filter .2s; }
  .ph { display: grid; place-items: center; padding: 1rem; text-align: center; color: var(--muted); }
  .open:hover img, .open:hover .ph { transform: translateY(-3px); }
  .name { margin-top: .4rem; padding: 0; border: 0; background: none; color: inherit; font: inherit; font-size: .9rem; text-align: left; cursor: pointer; }

  .others { font-size: .75rem; color: var(--muted); margin-top: .1rem; }

  .watched img, .watched .ph { filter: saturate(.3) brightness(.65); }
  .watched .name { opacity: .55; }

  /* Frosted pill: hidden until hover/focus, always shown once watched. */
  .pill {
    position: absolute; left: .5rem; bottom: .5rem;
    display: inline-flex; align-items: center; gap: .35rem;
    padding: .25rem .6rem; border-radius: 999px;
    border: 1px solid #ffffff22; background: #0d0f14a6; backdrop-filter: blur(8px);
    color: #d5d9e6; font: inherit; font-size: .72rem; cursor: pointer;
    opacity: 0; transform: translateY(4px); transition: opacity .15s, transform .15s, background .15s;
  }
  .card:hover .pill, .pill:focus-visible, .watched .pill { opacity: 1; transform: none; }
  .pill:hover { background: #0d0f14d9; }
  .watched .pill { background: #2b3a67d9; border-color: #6f86d166; color: #e6e9f7; }
  svg { opacity: .6; }
  .watched svg { opacity: 1; }
  @media (hover: none) { .pill { opacity: 1; transform: none; } }
</style>
