<script>
  import MatchPicker from './MatchPicker.svelte';
  import { addMovie } from './store.svelte.js';
  import { notify } from '../toast/toast.svelte.js';

  async function add(title, tmdbId) {
    const result = await addMovie({ title, tmdbId });
    if (result === 'added') notify(`Added "${title}"`);
    if (result === 'duplicate') notify(`"${title}" is already in the list`);
  }
</script>

<MatchPicker placeholder="Add a movie…" onpick={(r) => add(r.title, r.tmdbId)} onplain={(title) => add(title)} />
