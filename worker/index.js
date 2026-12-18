import { getUser } from './auth.js';
import { library, addMovie, removeMovie, setWatched, fixMatch } from './movies.js';

const json = (data, status) => Response.json(data, { status });

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const { method } = request;

    // Writes must be JSON: a plain cross-site HTML form can't send that, which blocks CSRF.
    if (method !== 'GET' && !request.headers.get('content-type')?.includes('application/json')) {
      return json({ error: 'JSON required' }, 415);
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
