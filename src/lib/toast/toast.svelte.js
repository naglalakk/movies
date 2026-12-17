// Tiny toast store: notify('Saved', { action: { label: 'Undo', run } })
export const toasts = $state([]);

let nextId = 0;

export function dismiss(id) {
  const i = toasts.findIndex((t) => t.id === id);
  if (i !== -1) toasts.splice(i, 1);
}

export function notify(message, { action, duration = 5000 } = {}) {
  const id = nextId++;
  toasts.push({ id, message, action });
  setTimeout(() => dismiss(id), duration);
}
