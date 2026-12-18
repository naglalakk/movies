<script>
  // selected: minimum TMDB rating, 0 = any
  let { selected = $bindable(0) } = $props();
  const options = [[0, 'Any'], [6, '6+'], [7, '7+'], [8, '8+']];
</script>

<div class="seg" role="group" aria-label="Minimum rating">
  <span class="label">★</span>
  {#each options as [value, label]}
    <button class:active={selected === value} aria-pressed={selected === value} onclick={() => (selected = value)}>{label}</button>
  {/each}
</div>

<style>
  .seg { display: inline-flex; align-items: center; background: var(--surface); border-radius: 8px; padding: 3px; gap: 2px; }
  .label { color: var(--muted); padding: 0 .4rem 0 .6rem; }
  button { background: none; border: 0; color: var(--muted); padding: .4rem .7rem; border-radius: 6px; cursor: pointer; font: inherit; }
  button.active { background: var(--accent-soft); color: var(--on-accent); }
</style>
