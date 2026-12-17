<script>
  import { lookup, hasKey } from './tmdb.js';
  import { isWatched, toggleWatched } from './store.svelte.js';

  let { movie, onselect } = $props();
  let info = $state(null);
  const watched = $derived(isWatched(movie));

  $effect(() => {
    if (!hasKey) return;
    lookup(movie.title, movie.tmdbId).then((d) => (info = d)).catch(() => {});
  });
</script>

<div class="card" class:watched>
  <button class="open" onclick={() => onselect(movie)}>
    {#if info?.poster}
      <img src={info.poster} alt="" loading="lazy" />
    {:else}
      <div class="ph">{movie.title}</div>
    {/if}
    <span class="name">{info?.title ?? movie.title}</span>
  </button>
  <button
    class="check"
    class:on={watched}
    onclick={() => toggleWatched(movie)}
    aria-pressed={watched}
    aria-label={watched ? 'Mark as not watched' : 'Mark as watched'}
    title={watched ? 'Watched — click to undo' : 'Mark as watched'}
  >✓</button>
</div>

<style>
  .card { position: relative; }
  .open { background: none; border: 0; padding: 0; color: inherit; cursor: pointer; text-align: left; width: 100%; }
  img, .ph { width: 100%; aspect-ratio: 2/3; border-radius: 8px; object-fit: cover; background: var(--surface); transition: transform .15s, opacity .15s; display: block; box-sizing: border-box; }
  .ph { display: grid; place-items: center; padding: 1rem; text-align: center; color: var(--muted); }
  .open:hover img, .open:hover .ph { transform: translateY(-3px); }
  .name { display: block; margin-top: .4rem; font-size: .9rem; }
  .watched img, .watched .ph, .watched .name { opacity: .45; }
  .check { position: absolute; top: .5rem; right: .5rem; width: 2rem; height: 2rem; border-radius: 50%; border: 2px solid #fff9; background: #000a; color: transparent; font-size: 1.1rem; cursor: pointer; display: grid; place-items: center; transition: background .15s, color .15s; }
  .check:hover { color: #fff9; }
  .check.on { background: var(--accent-soft); border-color: var(--accent); color: var(--on-accent); }
</style>
