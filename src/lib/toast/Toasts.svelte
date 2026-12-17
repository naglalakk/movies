<script>
  import { toasts, dismiss } from './toast.svelte.js';
</script>

<div class="stack" aria-live="polite">
  {#each toasts as t (t.id)}
    <div class="toast">
      <span>{t.message}</span>
      {#if t.action}
        <button class="act" onclick={() => { t.action.run(); dismiss(t.id); }}>{t.action.label}</button>
      {/if}
      <button class="x" onclick={() => dismiss(t.id)} aria-label="Dismiss">×</button>
    </div>
  {/each}
</div>

<style>
  .stack { position: fixed; bottom: 1.25rem; left: 50%; transform: translateX(-50%); display: flex; flex-direction: column; gap: .5rem; z-index: 20; align-items: center; }
  .toast { display: flex; align-items: center; gap: .75rem; background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: .6rem .9rem; box-shadow: 0 8px 24px #0008; animation: pop .18s ease-out; }
  .act { background: none; border: 0; color: var(--accent); font-weight: 600; cursor: pointer; }
  .x { background: none; border: 0; color: var(--muted); font-size: 1.1rem; cursor: pointer; }
  @keyframes pop { from { opacity: 0; transform: translateY(8px); } }
</style>
