import { getUser } from './auth.js';
import { library, addMovie, removeMovie, setWatched, fixMatch } from './movies.js';

const json = (data, status) => Response.json(data, { status });

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const { method } = request;

    if (method !== 'GET') {
      // Writes must be exactly application/json: a cross-site HTML form can't send that
      // without a CORS preflight, which we never approve.
      const type = (request.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
      if (type !== 'application/json') return json({ error: 'JSON required' }, 415);
      // Belt and braces: refuse writes the browser says came from another site.
      if (!['same-origin', 'none', null].includes(request.headers.get('Sec-Fetch-Site'))) {
        return json({ error: 'cross-site request refused' }, 403);
      }
    }

    const user = await getUser(request, env);
    if (!user) return json({ error: 'unauthorized' }, 401);

    try {
      if (pathname === '/api/library' && method === 'GET') return await library(env, user);
      if (pathname === '/api/movies' && method === 'POST') return await addMovie(env, user, await request.json());

      const m = pathname.match(/^\/api\/movies\/(\d+)(\/watched)?$/);
      if (m) {
        const id = Number(m[1]);
        if (m[2] && method === 'PUT') return await setWatched(env, user, id, await request.json());
        if (!m[2] && method === 'DELETE') return await removeMovie(env, id);
        if (!m[2] && method === 'PATCH') return await fixMatch(env, id, await request.json());
      }
      return json({ error: 'not found' }, 404);
    } catch (e) {
      if (e instanceof SyntaxError) return json({ error: 'invalid JSON' }, 400);
      console.error(e);
      return json({ error: 'server error' }, 500);
    }
  },
};
