/** JSON fetch helper for our own API. Throws an Error with .status on non-2xx. */
export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw Object.assign(new Error(`${method} ${path} failed (${res.status})`), { status: res.status });
  return res.json();
}
