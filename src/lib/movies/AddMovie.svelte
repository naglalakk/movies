<script>
  import { search, hasKey } from './tmdb.js';
  import { addMovie } from './store.svelte.js';
  import { notify } from '../toast/toast.svelte.js';

  let query = $state('');
  let results = $state([]);
  let busy = $state(false);

  async function submit(e) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    if (!hasKey) {
      notify(addMovie({ title: q }) ? `Added "${q}"` : `"${q}" is already in the list`);
      query = '';
      return;
    }
    busy = true;
    try {
      results = await search(q);
    } finally {
      busy = false;
    }
  }

  function pick(r) {
    const ok = addMovie({ title: r.title, tmdbId: r.tmdbId });
    notify(ok ? `Added "${r.title}"` : `"${r.title}" is already in the list`);
    results = [];
    query = '';
  }
</script>

<form onsubmit={submit}>
  <input bind:value={query} placeholder="Add a movie…" />
  <button disabled={busy}>{hasKey ? 'Search' : 'Add'}</button>
</form>

{#if results.length}
  <ul>
    {#each results as r (r.tmdbId)}
      <li>
        <button onclick={() => pick(r)}>
          {#if r.poster}<img src={r.poster} alt="" />{/if}
          <span>{r.title} <small>{r.year ?? ''}</small></span>
        </button>
      </li>
    {/each}
  </ul>
{/if}

<style>
  form { display: flex; gap: .5rem; }
  input { flex: 1; padding: .5rem .75rem; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: inherit; }
  form button { padding: .5rem 1rem; border-radius: 6px; border: 1px solid var(--accent); background: var(--accent-soft); color: var(--on-accent); cursor: pointer; }
  ul { list-style: none; padding: 0; margin: .5rem 0 0; background: var(--surface); border-radius: 8px; }
  li button { display: flex; align-items: center; gap: .75rem; width: 100%; padding: .4rem .75rem; background: none; border: 0; color: inherit; cursor: pointer; text-align: left; }
  li button:hover { background: #fff1; }
  li img { width: 32px; border-radius: 3px; }
  small { color: var(--muted); }
</style>
