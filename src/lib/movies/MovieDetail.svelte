<script>
  import { lookup, hasKey } from './tmdb.js';
  import { isWatched, toggleWatched, watchersOf, fixMatch } from './store.svelte.js';
  import MatchPicker from './MatchPicker.svelte';
  import { notify } from '../toast/toast.svelte.js';

  let { movie, onclose, onremove } = $props();
  let info = $state(null);
  let error = $state(null);
  let fixing = $state(false);
  const watchers = $derived(watchersOf(movie));

  async function pickMatch(r) {
    if (await fixMatch(movie, r.tmdbId)) {
      fixing = false;
      notify('Match updated');
    }
  }

  $effect(() => {
    info = null;
    error = null;
    if (!hasKey) return;
    lookup(movie.title, movie.tmdbId)
      .then((d) => (info = d ?? false))
      .catch((e) => (error = e.message));
  });
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && onclose()} />

<div class="backdrop" role="presentation" onclick={onclose}>
  <div class="modal" role="dialog" aria-modal="true" aria-label={movie.title} onclick={(e) => e.stopPropagation()}>
    <button class="close" onclick={onclose} aria-label="Close">×</button>

    {#if !hasKey}
      <h2>{movie.title}</h2>
      <p class="muted">Add a TMDB key to <code>.env</code> (see <code>.env.example</code>) to see descriptions, ratings and trailers.</p>
    {:else if error}
      <h2>{movie.title}</h2>
      <p class="muted">Couldn't load details ({error}).</p>
    {:else if info === null}
      <h2>{movie.title}</h2>
      <p class="muted">Loading…</p>
    {:else if info === false}
      <h2>{movie.title}</h2>
      <p class="muted">No match found on TMDB.</p>
    {:else}
      <div class="top">
        {#if info.poster}<img src={info.poster} alt="" />{/if}
        <div>
          <h2>{info.title} <span class="muted">({info.year})</span></h2>
          {#if info.tagline}<p class="muted"><em>{info.tagline}</em></p>{/if}
          <p class="meta">
            {#if info.rating}★ {info.rating}/10 <span class="muted">({info.votes?.toLocaleString()} votes)</span>{/if}
            {#if info.runtime} · {info.runtime} min{/if}
          </p>
          <p class="genres">{info.genres.join(' · ')}</p>
          <p>{info.overview}</p>
        </div>
      </div>
      {#if info.trailerKey}
        <div class="trailer">
          <iframe
            src="https://www.youtube-nocookie.com/embed/{info.trailerKey}"
            title="{info.title} trailer"
            allow="encrypted-media; picture-in-picture"
            allowfullscreen
          ></iframe>
        </div>
      {/if}
    {/if}

    <p class="muted watchers">
      {#if watchers.length}Watched by {watchers.map((w) => (w.me ? 'you' : w.name)).join(', ')}{:else}Nobody has watched this yet{/if}
    </p>

    {#if fixing}
      <div class="fix">
        <MatchPicker initial={movie.title} placeholder="Search for the right movie…" onpick={pickMatch} />
      </div>
    {/if}

    <div class="actions">
      <button class="watch" class:on={isWatched(movie)} onclick={() => toggleWatched(movie)}>
        {isWatched(movie) ? '✓ Watched' : 'Mark as watched'}
      </button>
      {#if hasKey}
        <button class="fixbtn" onclick={() => (fixing = !fixing)}>{fixing ? 'Cancel' : 'Wrong movie?'}</button>
      {/if}
      <button class="remove" onclick={() => onremove(movie)}>Remove from list</button>
    </div>
  </div>
</div>

<style>
  .backdrop { position: fixed; inset: 0; background: #000a; display: grid; place-items: center; padding: 1rem; z-index: 10; }
  .modal { position: relative; background: var(--bg); border-radius: 12px; max-width: 760px; width: 100%; max-height: 92vh; overflow: auto; padding: 1.5rem; }
  .close { position: absolute; top: .5rem; right: .75rem; background: none; border: 0; color: inherit; font-size: 1.6rem; cursor: pointer; }
  .top { display: flex; gap: 1.25rem; }
  .top img { width: 160px; align-self: flex-start; border-radius: 8px; }
  h2 { margin: 0 0 .25rem; }
  .muted { color: var(--muted); font-weight: normal; }
  .meta { font-size: 1.05rem; }
  .genres { color: var(--muted); }
  .watchers { margin: 1rem 0 0; font-size: .9rem; }
  .fix { margin-top: .75rem; }
  .fixbtn { background: none; border: 1px solid var(--border); color: var(--muted); padding: .4rem .8rem; border-radius: 6px; cursor: pointer; }
  .fixbtn:hover { color: inherit; }
  .actions { margin-top: .75rem; display: flex; flex-wrap: wrap; gap: .5rem; }
  .watch { background: var(--surface); border: 1px solid var(--border); color: inherit; padding: .4rem .8rem; border-radius: 6px; cursor: pointer; }
  .watch.on { background: var(--accent-soft); border-color: var(--accent); color: var(--on-accent); }
  .remove { background: none; border: 1px solid var(--border); color: var(--muted); padding: .4rem .8rem; border-radius: 6px; cursor: pointer; }
  .remove:hover { color: #ff6b6b; border-color: #ff6b6b; }
  .trailer { margin-top: 1rem; aspect-ratio: 16/9; }
  iframe { width: 100%; height: 100%; border: 0; border-radius: 8px; }
  @media (max-width: 560px) { .top { flex-direction: column; } }
</style>
