<script>
  // genres: [{ name, count }], selected: string[] (empty = all)
  let { genres, selected = $bindable([]) } = $props();

  function toggle(name) {
    selected = selected.includes(name) ? selected.filter((g) => g !== name) : [...selected, name];
  }
</script>

<div class="tags" role="group" aria-label="Filter by category">
  <button class="tag" class:active={!selected.length} aria-pressed={!selected.length} onclick={() => (selected = [])}>All</button>
  {#each genres as g (g.name)}
    <button class="tag" class:active={selected.includes(g.name)} aria-pressed={selected.includes(g.name)} onclick={() => toggle(g.name)}>
      {g.name} <span>{g.count}</span>
    </button>
  {/each}
</div>

<style>
  .tags { display: flex; flex-wrap: wrap; gap: .4rem; margin-top: .75rem; }
  .tag { background: var(--surface); border: 1px solid var(--border); color: var(--muted); padding: .25rem .7rem; border-radius: 999px; cursor: pointer; font: inherit; font-size: .85rem; transition: background .12s, color .12s; }
  .tag:hover { color: #eceef3; }
  .tag span { font-size: .8em; opacity: .7; }
  .tag.active { background: var(--accent-soft); border-color: var(--accent); color: var(--on-accent); }
</style>
